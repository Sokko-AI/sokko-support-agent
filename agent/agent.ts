import { defineAgent } from "eve";
import { sokkoAgentModel } from "@sokko/eve";

// Sokko injects the model credential and EVE_MODEL into the pod at runtime.
// sokkoAgentModel() resolves the model on the first model step, so `eve build`
// (which evaluates this module without credentials) never touches the env.
export default defineAgent({ model: sokkoAgentModel() });
