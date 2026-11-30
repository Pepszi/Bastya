/** Submits the Kapcsolat form to FormSubmit's AJAX endpoint and shows the result inline. */

export function initContactForm() {
	const form = document.querySelector<HTMLFormElement>('[data-contact-form]');
	if (!form || form.dataset.contactReady === 'true') return;
	form.dataset.contactReady = 'true';

	const status = form.querySelector<HTMLElement>('[data-contact-status]');
	const submit = form.querySelector<HTMLButtonElement>('[data-contact-submit]');
	const subjectField = form.querySelector<HTMLInputElement>('[data-contact-subject]');
	const emailField = form.querySelector<HTMLInputElement>('[data-contact-email]');
	const defaultLabel = submit?.textContent?.trim() || 'Küldés';
	const endpoint = form.dataset.contactEndpoint;
	if (!endpoint) return;

	form.addEventListener('submit', async (event) => {
		event.preventDefault();
		event.stopPropagation();

		if (submit) {
			submit.disabled = true;
			submit.textContent = 'Küldés…';
			submit.setAttribute('aria-busy', 'true');
		}
		form.setAttribute('aria-busy', 'true');

		const body = new FormData(form);
		if (subjectField) body.set('_subject', `Kapcsolat: ${subjectField.value}`);
		if (emailField) body.set('_replyto', emailField.value);

		try {
			const response = await fetch(endpoint, {
				method: 'POST',
				headers: { Accept: 'application/json' },
				body,
			});
			const data = (await response.json().catch(() => null)) as {
				success?: string | boolean;
				message?: string;
			} | null;
			const ok = response.ok && (data?.success === true || data?.success === 'true');
			if (!ok) throw new Error(data?.message || 'submit failed');

			form.reset();
			showStatus(status, 'Köszönjük. Az üzenetet megkaptuk, hamarosan válaszolunk.', false);
		} catch (error) {
			const code = error instanceof Error ? error.message : '';
			if (code) console.error('[contact] FormSubmit:', code);
			const message =
				/activation/i.test(code)
					? 'A FormSubmit fiókot még aktiválni kell: nyisd meg az info@bastyaalapitvany.hu címre küldött levelet, és kattints az Activate Form linkre. Utána az űrlap működni fog.'
					: /rate limit/i.test(code)
						? 'Túl sok kísérlet történt. Várj néhány percet, majd próbáld újra.'
						: 'Az üzenetet nem sikerült elküldeni. Próbáld újra, vagy írj az info@bastyaalapitvany.hu címre.';
			showStatus(status, message, true);
		} finally {
			form.removeAttribute('aria-busy');
			if (submit) {
				submit.disabled = false;
				submit.textContent = defaultLabel;
				submit.removeAttribute('aria-busy');
			}
		}
	});
}

function showStatus(status: HTMLElement | null, message: string, isError: boolean) {
	if (!status) return;
	const text = status.querySelector<HTMLElement>('[data-contact-status-text]');
	const icon = status.querySelector<HTMLElement>('[data-contact-status-icon]');
	if (text) text.textContent = message;
	status.classList.toggle('text-success', !isError);
	status.classList.toggle('text-primary', isError);
	icon?.classList.toggle('hidden', isError);
	status.hidden = false;
	status.setAttribute('role', isError ? 'alert' : 'status');
}
