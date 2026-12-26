import { environment } from '../../../environments/environment';

/** With no node to talk to, each visitor gets a chain of their own in the browser. */
export const DEMO = !environment.apiUrl;

/** Somebody to send coins to. Nobody holds its key. */
export const DEMO_FRIEND = '04' + 'c0ffee42'.repeat(16);
