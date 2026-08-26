import { getSession } from "./API-SESSION-01.js";
import { buildSigninRedirectUrl } from "./API-SESSION-02.js";

export const sessionService = {
	getSession,
	buildSigninRedirectUrl,
};
