# Central Xedruo Identity integration

Company slug: `adom-global-commerce`.

`src/lib/xedruoIdentityBridge.js` defines the central registration RPC contract, but Adom currently authenticates with Convex Auth. It must not be called with a Convex user ID or Convex token: the bridge requires a Google-linked central Supabase session. The next integration step is an in-app Google Identity handoff to a trusted server-side bridge, while preserving Convex `_id` references and all marketplace records.

Do not replace Convex Auth or auto-merge accounts by email. SMS OTP remains deferred.
