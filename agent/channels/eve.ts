import { eveChannel } from "eve/channels/eve";
import { localDev, placeholderAuth, vercelOidc } from "eve/channels/auth";
import { sokkoAttachAuth } from "@sokko/eve";

export default eveChannel({ auth: [sokkoAttachAuth(), vercelOidc(), localDev(), placeholderAuth()] });
