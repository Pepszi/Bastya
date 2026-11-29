/** Serves the Astro site on Cloudflare and runs EmDash scheduled publishing. */

import type { ExportedHandler } from '@cloudflare/workers-types';
import handler, {
	createScheduledHandler,
	EmDashRoom,
	EmDashRoomSite,
	PluginBridge,
} from '@emdash-cms/cloudflare/worker';

export { EmDashRoom, EmDashRoomSite, PluginBridge };

export default {
	...handler,
	scheduled: createScheduledHandler(),
} satisfies ExportedHandler;
