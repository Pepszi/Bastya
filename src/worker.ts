/** Serves the Astro site on Cloudflare and runs EmDash scheduled publishing. */

import type { ExportedHandler } from '@cloudflare/workers-types';
import handler, {
	createScheduledHandler,
	EmDashRoom,
	EmDashRoomSite,
	handleRoomUpgrade,
	PluginBridge,
} from '@emdash-cms/cloudflare/worker';

const CANONICAL_HOST = 'www.bastyaalapitvany.hu';

export { EmDashRoom, EmDashRoomSite, PluginBridge };

export default {
	...handler,
	fetch(request, env, ctx) {
		const url = new URL(request.url);
		if (url.hostname === 'bastyaalapitvany.hu') {
			url.hostname = CANONICAL_HOST;
			return Response.redirect(url.toString(), 301);
		}
		const upgrade = handleRoomUpgrade(request, env);
		if (upgrade) return upgrade;
		return handler.fetch(request, env, ctx);
	},
	scheduled: createScheduledHandler(),
} satisfies ExportedHandler;
