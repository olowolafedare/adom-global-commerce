(()=>{"use strict";module.exports=["[externals]/pg [external] (pg, esm_import, [project]/node_modules/pg)",((__turbopack_context__) => {


return __turbopack_context__.a(async (__turbopack_handle_async_dependencies__, __turbopack_async_result__) => { try {
var mod = await __turbopack_context__.y("pg-587764f78a6c7a9c");

__turbopack_context__.n(mod);
__turbopack_async_result__();
} catch(e) { __turbopack_async_result__(e); } }, true);}),"[project]/node_modules/@opennextjs/cloudflare/dist/api/cloudflare-context.js [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "getCloudflareContext",
    ()=>getCloudflareContext,
    "initOpenNextCloudflareForDev",
    ()=>initOpenNextCloudflareForDev
]);
var __TURBOPACK__import$2e$meta__ = {
    get url () {
        return __turbopack_context__.F("node_modules/@opennextjs/cloudflare/dist/api/cloudflare-context.js");
    },
    env: {
        DEV: true,
        PROD: false,
        MODE: "development",
        BASE_URL: "/",
        SSR: true
    },
    get turbopackHot () {
        return __turbopack_context__.m.hot;
    }
};
/**
 * Symbol used as an index in the global scope to set and retrieve the Cloudflare context
 *
 * This is used both in production (in the actual built worker) and in development (`next dev`)
 *
 * Note: this symbol needs to be kept in sync with the one used in `src/cli/templates/worker.ts`
 */ const cloudflareContextSymbol = Symbol.for("__cloudflare-context__");
function getCloudflareContext(options = {
    async: false
}) {
    return options.async ? getCloudflareContextAsync() : getCloudflareContextSync();
}
/**
 * Get the cloudflare context from the current global scope
 */ function getCloudflareContextFromGlobalScope() {
    const global = globalThis;
    return global[cloudflareContextSymbol];
}
/**
 * Detects whether the current code is being evaluated in a statically generated route
 */ function inSSG() {
    const global = globalThis;
    // Note: Next.js sets globalThis.__NEXT_DATA__.nextExport to true for SSG routes
    // source: https://github.com/vercel/next.js/blob/4e394608423/packages/next/src/export/worker.ts#L55-L57)
    return global.__NEXT_DATA__?.nextExport === true;
}
/**
 * Utility to get the current Cloudflare context in sync mode
 */ function getCloudflareContextSync() {
    const cloudflareContext = getCloudflareContextFromGlobalScope();
    if (cloudflareContext) {
        return cloudflareContext;
    }
    // The sync mode of `getCloudflareContext`, relies on the context being set on the global state
    // by either the worker entrypoint (in prod) or by `initOpenNextCloudflareForDev` (in dev), neither
    // can work during SSG since for SSG Next.js creates (jest) workers that don't get access to the
    // normal global state so we throw with a helpful error message.
    if (inSSG()) {
        throw new Error(`\n\nERROR: \`getCloudflareContext\` has been called in sync mode in either a static route or at the top level of a non-static one,` + ` both cases are not allowed but can be solved by either:\n` + `  - make sure that the call is not at the top level and that the route is not static\n` + `  - call \`getCloudflareContext({async: true})\` to use the \`async\` mode\n` + `  - avoid calling \`getCloudflareContext\` in the route\n`);
    }
    throw new Error(initOpenNextCloudflareForDevErrorMsg);
}
/**
 * Utility to get the current Cloudflare context in async mode
 */ async function getCloudflareContextAsync() {
    const cloudflareContext = getCloudflareContextFromGlobalScope();
    if (cloudflareContext) {
        return cloudflareContext;
    }
    // Note: Next.js sets process.env.NEXT_RUNTIME to 'nodejs' when the runtime in use is the node.js one
    // We want to detect when the runtime is the node.js one so that during development (`next dev`) we know wether
    // we are or not in a node.js process and that access to wrangler's node.js apis
    const inNodejsRuntime = ("TURBOPACK compile-time value", "nodejs") === "nodejs";
    if (inNodejsRuntime || inSSG()) {
        // we're in a node.js process and also in "async mode" so we can use wrangler to asynchronously get the context
        const cloudflareContext = await getCloudflareContextFromWrangler();
        addCloudflareContextToNodejsGlobal(cloudflareContext);
        return cloudflareContext;
    }
    //TURBOPACK unreachable
    ;
}
// Fails to compile when the local type drifts from wrangler's.
// The import is only used here, so it is elided from the published `.d.ts`.
true;
let initOpenNextCloudflareForDevPromise;
function initOpenNextCloudflareForDev(options) {
    if (initOpenNextCloudflareForDevPromise) {
        console.warn("`initOpenNextCloudflareForDev` should only be called once, at the top of your Next.js config file. Subsequent calls are ignored.");
    }
    initOpenNextCloudflareForDevPromise ??= initOpenNextCloudflareForDevImpl(options);
    return initOpenNextCloudflareForDevPromise;
}
/**
 * Implementation of `initOpenNextCloudflareForDev`.
 *
 * The initialization is skipped when `shouldContextInitializationRun` returns `false`.
 *
 * @param options options on how the function should operate and if/where to persist the platform data
 * @returns a promise resolved once the initialization is complete or skipped
 */ async function initOpenNextCloudflareForDevImpl(options) {
    const shouldInitializationRun = shouldContextInitializationRun();
    if (!shouldInitializationRun) return;
    if (options?.environment && process.env.NEXT_DEV_WRANGLER_ENV) {
        console.warn(`'initOpenNextCloudflareForDev' has been called with an environment option while NEXT_DEV_WRANGLER_ENV is set.` + ` NEXT_DEV_WRANGLER_ENV will be ignored and the environment will be set to: '${options.environment}'`);
    }
    const context = await getCloudflareContextFromWrangler(options);
    addCloudflareContextToNodejsGlobal(context);
    await monkeyPatchVmModuleEdgeContext(context);
}
/**
 * Next dev server imports the config file twice (in two different processes, making it hard to track),
 * this causes the initialization to run twice as well, to keep things clean, not allocate extra
 * resources (i.e. instantiate two miniflare instances) and avoid extra potential logs, it would be best
 * to run the initialization only once, this function is used to try to make it so that it does, it returns
 * a flag which indicates if the initialization should run in the current process or not.
 *
 * @returns boolean indicating if the initialization should run
 */ function shouldContextInitializationRun() {
    // via debugging we've seen that AsyncLocalStorage is only set in one of the
    // two processes so we're using it as the differentiator between the two
    const AsyncLocalStorage = globalThis["AsyncLocalStorage"];
    return !!AsyncLocalStorage;
}
/**
 * Adds the cloudflare context to the global scope of the current node.js process, enabling
 * future calls to `getCloudflareContext` to retrieve and return such context
 *
 * @param cloudflareContext the cloudflare context to add to the node.sj global scope
 */ function addCloudflareContextToNodejsGlobal(cloudflareContext) {
    const global = globalThis;
    global[cloudflareContextSymbol] = cloudflareContext;
}
/**
 * Next.js uses the Node.js vm module's `runInContext()` function to evaluate edge functions
 * in a runtime context that tries to simulate as accurately as possible the actual production runtime
 * behavior, see: https://github.com/vercel/next.js/blob/9a1cd3/packages/next/src/server/web/sandbox/context.ts#L525-L527
 *
 * This function monkey-patches the Node.js `vm` module to override the `runInContext()` function so that the
 * cloudflare context is added to the runtime context's global scope before edge functions are evaluated
 *
 * @param cloudflareContext the cloudflare context to patch onto the "edge" runtime context global scope
 */ async function monkeyPatchVmModuleEdgeContext(cloudflareContext) {
    const require = (await import(/* webpackIgnore: true */ `${"__module".replaceAll("_", "")}`)).default.createRequire(__TURBOPACK__import$2e$meta__.url);
    // eslint-disable-next-line unicorn/prefer-node-protocol -- the `next dev` compiler doesn't accept the node prefix
    const vmModule = require("vm");
    const originalRunInContext = vmModule.runInContext.bind(vmModule);
    vmModule.runInContext = (code, contextifiedObject, options)=>{
        const runtimeContext = contextifiedObject;
        runtimeContext[cloudflareContextSymbol] ??= cloudflareContext;
        return originalRunInContext(code, contextifiedObject, options);
    };
}
/**
 * Gets a cloudflare context object from wrangler
 *
 * @returns the cloudflare context ready for use
 */ async function getCloudflareContextFromWrangler(options) {
    // Note: we never want wrangler to be bundled in the Next.js app, that's why the import below looks like it does
    const { getPlatformProxy } = await import(/* webpackIgnore: true */ `${"__wrangler".replaceAll("_", "")}`);
    // This allows the selection of a wrangler environment while running in next dev mode
    const environment = options?.environment ?? process.env.NEXT_DEV_WRANGLER_ENV;
    const { env, cf, ctx } = await getPlatformProxy({
        ...options,
        // The `env` passed to the fetch handler does not contain variables from `.env*` files.
        // because we invoke wrangler with `CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV`=`"false"`.
        // Initializing `envFiles` with an empty list is the equivalent for this API call.
        envFiles: [],
        environment
    });
    return {
        env,
        cf: cf,
        ctx: ctx
    };
}
// In production the cloudflare context is initialized by the worker so it is always available.
// During local development (`next dev`) it might be missing only if the developers hasn't called
// the `initOpenNextCloudflareForDev` function in their Next.js config file
const initOpenNextCloudflareForDevErrorMsg = `\n\nERROR: \`getCloudflareContext\` has been called without having called` + ` \`initOpenNextCloudflareForDev\` from the Next.js config file.\n` + `You should update your Next.js config file as shown below:\n\n` + "   ```\n   // next.config.mjs\n\n" + `   import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";\n\n` + `   initOpenNextCloudflareForDev();\n\n` + "   const nextConfig = { ... };\n" + "   export default nextConfig;\n" + "   ```\n" + "\n";
}),"[project]/node_modules/@opennextjs/cloudflare/dist/api/config.js [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "defineCloudflareConfig",
    ()=>defineCloudflareConfig,
    "getDeploymentId",
    ()=>getDeploymentId,
    "getOpenNextConfig",
    ()=>getOpenNextConfig
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$opennextjs$2f$cloudflare$2f$dist$2f$api$2f$overrides$2f$asset$2d$resolver$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/@opennextjs/cloudflare/dist/api/overrides/asset-resolver/index.js [app-route] (ecmascript)");
;
function defineCloudflareConfig(config = {}) {
    const { incrementalCache, tagCache, queue, cachePurge, enableCacheInterception = false, routePreloadingBehavior = "none" } = config;
    return {
        default: {
            override: {
                wrapper: "cloudflare-node",
                converter: "edge",
                proxyExternalRequest: "fetch",
                incrementalCache: resolveIncrementalCache(incrementalCache),
                tagCache: resolveTagCache(tagCache),
                queue: resolveQueue(queue),
                cdnInvalidation: resolveCdnInvalidation(cachePurge)
            },
            routePreloadingBehavior
        },
        // node:crypto is used to compute cache keys
        edgeExternals: [
            "node:crypto"
        ],
        cloudflare: {
            useWorkerdCondition: true
        },
        dangerous: {
            enableCacheInterception
        },
        middleware: {
            external: true,
            override: {
                wrapper: "cloudflare-edge",
                converter: "edge",
                proxyExternalRequest: "fetch",
                incrementalCache: resolveIncrementalCache(incrementalCache),
                tagCache: resolveTagCache(tagCache),
                queue: resolveQueue(queue)
            },
            assetResolver: ()=>__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$opennextjs$2f$cloudflare$2f$dist$2f$api$2f$overrides$2f$asset$2d$resolver$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["default"]
        }
    };
}
function resolveIncrementalCache(value = "dummy") {
    if (typeof value === "string") {
        return value;
    }
    return typeof value === "function" ? value : ()=>value;
}
function resolveTagCache(value = "dummy") {
    if (typeof value === "string") {
        return value;
    }
    return typeof value === "function" ? value : ()=>value;
}
function resolveQueue(value = "dummy") {
    if (typeof value === "string") {
        return value;
    }
    return typeof value === "function" ? value : ()=>value;
}
function resolveCdnInvalidation(value = "dummy") {
    if (typeof value === "string") {
        return value;
    }
    return typeof value === "function" ? value : ()=>value;
}
function getOpenNextConfig(buildOpts) {
    return buildOpts.config;
}
function getDeploymentId() {
    return `dpl-${new Date().getTime().toString(36)}`;
}
}),"[project]/node_modules/@opennextjs/cloudflare/dist/api/index.js [app-route] (ecmascript) <locals>",((__turbopack_context__) => {


__turbopack_context__.s([]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$opennextjs$2f$cloudflare$2f$dist$2f$api$2f$config$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/@opennextjs/cloudflare/dist/api/config.js [app-route] (ecmascript)");
;
;
}),"[project]/node_modules/@opennextjs/cloudflare/dist/api/overrides/asset-resolver/index.js [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "default",
    ()=>__TURBOPACK__default__export__,
    "isUserWorkerFirst",
    ()=>isUserWorkerFirst
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$opennextjs$2f$cloudflare$2f$dist$2f$api$2f$cloudflare$2d$context$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/@opennextjs/cloudflare/dist/api/cloudflare-context.js [app-route] (ecmascript)");
;
/**
 * Serves assets when `run_worker_first` is set to true.
 *
 * When `run_worker_first` is `false`, the assets are served directly bypassing Next routing.
 *
 * When it is `true`, assets are served from the routing layer. It should be used when assets
 * should be behind the middleware or when skew protection is enabled.
 *
 * Like Next.js, public files are only served at their exact path. This is ensured by the `html_handling`
 * and `not_found_handling` assets config which are checked at build time (see `ensureAssetsConfig`).
 *
 * See https://developers.cloudflare.com/workers/static-assets/binding/#run_worker_first
 */ const resolver = {
    name: "cloudflare-asset-resolver",
    async maybeGetAssetResult (event) {
        const { ASSETS } = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f40$opennextjs$2f$cloudflare$2f$dist$2f$api$2f$cloudflare$2d$context$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getCloudflareContext"])().env;
        if (!ASSETS || !isUserWorkerFirst(globalThis.__ASSETS_RUN_WORKER_FIRST__, event.rawPath)) {
            // Only handle assets when the user worker runs first for the path
            return undefined;
        }
        const { method, headers } = event;
        if (method !== "GET" && method != "HEAD") {
            return undefined;
        }
        const url = new URL(event.rawPath, "https://assets.local");
        const response = await ASSETS.fetch(url, {
            headers,
            method,
            // Redirects (e.g. to the canonical encoding of the path or from `_redirects`) are returned to the client
            // so that the middleware runs for the target.
            redirect: "manual"
        });
        if (response.status === 404) {
            await response.body?.cancel();
            return undefined;
        }
        return {
            type: "core",
            statusCode: response.status,
            headers: Object.fromEntries(response.headers.entries()),
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            body: getResponseBody(method, response),
            isBase64Encoded: false
        };
    }
};
/**
 * Returns the response body for an asset result.
 *
 * HEAD responses must return `null` because `response.body` is `null` per the HTTP spec
 * and the `new ReadableStream()` fallback would create a stream that never closes, hanging the Worker.
 *
 * @param method - The HTTP method of the request.
 * @param response - The response from the ASSETS binding.
 * @returns The body to use in the internal result.
 */ // eslint-disable-next-line @typescript-eslint/no-explicit-any
function getResponseBody(method, response) {
    if (method === "HEAD") {
        return null;
    }
    // Workers and Node ReadableStream types differ.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return response.body || new ReadableStream();
}
function isUserWorkerFirst(runWorkerFirst, pathname) {
    if (!Array.isArray(runWorkerFirst)) {
        return runWorkerFirst ?? false;
    }
    let hasPositiveMatch = false;
    for (let rule of runWorkerFirst){
        let isPositiveRule = true;
        if (rule.startsWith("!")) {
            rule = rule.slice(1);
            isPositiveRule = false;
        } else if (hasPositiveMatch) {
            continue;
        }
        // - Escapes special characters
        // - Replaces * with .*
        const match = new RegExp(`^${rule.replace(/([[\]().*+?^$|{}\\])/g, "\\$1").replace("\\*", ".*")}$`).test(pathname);
        if (match) {
            if (isPositiveRule) {
                hasPositiveMatch = true;
            } else {
                // Exit early when there is a negative match
                return false;
            }
        }
    }
    return hasPositiveMatch;
}
const __TURBOPACK__default__export__ = resolver;
}),"[project]/node_modules/hono/dist/compose.js [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "compose",
    ()=>compose
]);
// src/compose.ts
var compose = (middleware, onError, onNotFound)=>{
    return (context, next)=>{
        let index = -1;
        return dispatch(0);
        //TURBOPACK unreachable
        ;
        async function dispatch(i) {
            if (i <= index) {
                throw new Error("next() called multiple times");
            }
            index = i;
            let res;
            let isError = false;
            let handler;
            if (middleware[i]) {
                handler = middleware[i][0][0];
                context.req.routeIndex = i;
            } else {
                handler = i === middleware.length && next || void 0;
            }
            if (handler) {
                try {
                    res = await handler(context, ()=>dispatch(i + 1));
                } catch (err) {
                    if (err instanceof Error && onError) {
                        context.error = err;
                        res = await onError(err, context);
                        isError = true;
                    } else {
                        throw err;
                    }
                }
            } else {
                if (context.finalized === false && onNotFound) {
                    res = await onNotFound(context);
                }
            }
            if (res && (context.finalized === false || isError)) {
                context.res = res;
            }
            return context;
        }
    };
};
;
}),"[project]/node_modules/hono/dist/context.js [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "Context",
    ()=>Context,
    "TEXT_PLAIN",
    ()=>TEXT_PLAIN
]);
// src/context.ts
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$request$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/request.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$utils$2f$html$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/utils/html.js [app-route] (ecmascript)");
;
;
var TEXT_PLAIN = "text/plain; charset=UTF-8";
var setDefaultContentType = (contentType, headers)=>{
    return {
        "Content-Type": contentType,
        ...headers
    };
};
var createResponseInstance = (body, init)=>new Response(body, init);
var Context = class {
    #rawRequest;
    #req;
    /**
   * `.env` can get bindings (environment variables, secrets, KV namespaces, D1 database, R2 bucket etc.) in Cloudflare Workers.
   *
   * @see {@link https://hono.dev/docs/api/context#env}
   *
   * @example
   * ```ts
   * // Environment object for Cloudflare Workers
   * app.get('*', async c => {
   *   const counter = c.env.COUNTER
   * })
   * ```
   */ env = {};
    #var;
    finalized = false;
    /**
   * `.error` can get the error object from the middleware if the Handler throws an error.
   *
   * @see {@link https://hono.dev/docs/api/context#error}
   *
   * @example
   * ```ts
   * app.use('*', async (c, next) => {
   *   await next()
   *   if (c.error) {
   *     // do something...
   *   }
   * })
   * ```
   */ error;
    #status;
    #executionCtx;
    #res;
    #layout;
    #renderer;
    #notFoundHandler;
    #preparedHeaders;
    #matchResult;
    #path;
    /**
   * Creates an instance of the Context class.
   *
   * @param req - The Request object.
   * @param options - Optional configuration options for the context.
   */ constructor(req, options){
        this.#rawRequest = req;
        if (options) {
            this.#executionCtx = options.executionCtx;
            this.env = options.env;
            this.#notFoundHandler = options.notFoundHandler;
            this.#path = options.path;
            this.#matchResult = options.matchResult;
        }
    }
    /**
   * `.req` is the instance of {@link HonoRequest}.
   */ get req() {
        this.#req ??= new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$request$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["HonoRequest"](this.#rawRequest, this.#path, this.#matchResult);
        return this.#req;
    }
    /**
   * @see {@link https://hono.dev/docs/api/context#event}
   * The FetchEvent associated with the current request.
   *
   * @throws Will throw an error if the context does not have a FetchEvent.
   */ get event() {
        if (this.#executionCtx && "respondWith" in this.#executionCtx) {
            return this.#executionCtx;
        } else {
            throw Error("This context has no FetchEvent");
        }
    }
    /**
   * @see {@link https://hono.dev/docs/api/context#executionctx}
   * The ExecutionContext associated with the current request.
   *
   * @throws Will throw an error if the context does not have an ExecutionContext.
   */ get executionCtx() {
        if (this.#executionCtx) {
            return this.#executionCtx;
        } else {
            throw Error("This context has no ExecutionContext");
        }
    }
    /**
   * @see {@link https://hono.dev/docs/api/context#res}
   * The Response object for the current request.
   */ get res() {
        return this.#res ||= createResponseInstance(null, {
            headers: this.#preparedHeaders ??= new Headers()
        });
    }
    /**
   * Sets the Response object for the current request.
   *
   * @param _res - The Response object to set.
   */ set res(_res) {
        if (this.#res && _res) {
            _res = createResponseInstance(_res.body, _res);
            for (const [k, v] of this.#res.headers.entries()){
                if (k === "content-type") {
                    continue;
                }
                if (k === "set-cookie") {
                    const cookies = this.#res.headers.getSetCookie();
                    _res.headers.delete("set-cookie");
                    for (const cookie of cookies){
                        _res.headers.append("set-cookie", cookie);
                    }
                } else {
                    _res.headers.set(k, v);
                }
            }
        }
        this.#res = _res;
        this.finalized = true;
    }
    /**
   * `.render()` can create a response within a layout.
   *
   * @see {@link https://hono.dev/docs/api/context#render-setrenderer}
   *
   * @example
   * ```ts
   * app.get('/', (c) => {
   *   return c.render('Hello!')
   * })
   * ```
   */ render = (...args)=>{
        this.#renderer ??= (content)=>this.html(content);
        return this.#renderer(...args);
    };
    /**
   * Sets the layout for the response.
   *
   * @param layout - The layout to set.
   * @returns The layout function.
   */ setLayout = (layout)=>this.#layout = layout;
    /**
   * Gets the current layout for the response.
   *
   * @returns The current layout function.
   */ getLayout = ()=>this.#layout;
    /**
   * `.setRenderer()` can set the layout in the custom middleware.
   *
   * @see {@link https://hono.dev/docs/api/context#render-setrenderer}
   *
   * @example
   * ```tsx
   * app.use('*', async (c, next) => {
   *   c.setRenderer((content) => {
   *     return c.html(
   *       <html>
   *         <body>
   *           <p>{content}</p>
   *         </body>
   *       </html>
   *     )
   *   })
   *   await next()
   * })
   * ```
   */ setRenderer = (renderer)=>{
        this.#renderer = renderer;
    };
    /**
   * `.header()` can set headers.
   *
   * @see {@link https://hono.dev/docs/api/context#header}
   *
   * @example
   * ```ts
   * app.get('/welcome', (c) => {
   *   // Set headers
   *   c.header('X-Message', 'Hello!')
   *   c.header('Content-Type', 'text/plain')
   *
   *   return c.body('Thank you for coming')
   * })
   * ```
   */ header = (name, value, options)=>{
        if (this.finalized) {
            this.#res = createResponseInstance(this.#res.body, this.#res);
        }
        const headers = this.#res ? this.#res.headers : this.#preparedHeaders ??= new Headers();
        if (value === void 0) {
            headers.delete(name);
        } else if (options?.append) {
            headers.append(name, value);
        } else {
            headers.set(name, value);
        }
    };
    status = (status)=>{
        this.#status = status;
    };
    /**
   * `.set()` can set the value specified by the key.
   *
   * @see {@link https://hono.dev/docs/api/context#set-get}
   *
   * @example
   * ```ts
   * app.use('*', async (c, next) => {
   *   c.set('message', 'Hono is hot!!')
   *   await next()
   * })
   * ```
   */ set = (key, value)=>{
        this.#var ??= /* @__PURE__ */ new Map();
        this.#var.set(key, value);
    };
    /**
   * `.get()` can use the value specified by the key.
   *
   * @see {@link https://hono.dev/docs/api/context#set-get}
   *
   * @example
   * ```ts
   * app.get('/', (c) => {
   *   const message = c.get('message')
   *   return c.text(`The message is "${message}"`)
   * })
   * ```
   */ get = (key)=>{
        return this.#var ? this.#var.get(key) : void 0;
    };
    /**
   * `.var` can access the value of a variable.
   *
   * @see {@link https://hono.dev/docs/api/context#var}
   *
   * @example
   * ```ts
   * const result = c.var.client.oneMethod()
   * ```
   */ // c.var.propName is a read-only
    get var() {
        if (!this.#var) {
            return {};
        }
        return Object.fromEntries(this.#var);
    }
    #newResponse(data, arg, headers) {
        const responseHeaders = this.#res ? new Headers(this.#res.headers) : this.#preparedHeaders ?? new Headers();
        if (typeof arg === "object" && "headers" in arg) {
            const argHeaders = arg.headers instanceof Headers ? arg.headers : new Headers(arg.headers);
            for (const [key, value] of argHeaders){
                if (key.toLowerCase() === "set-cookie") {
                    responseHeaders.append(key, value);
                } else {
                    responseHeaders.set(key, value);
                }
            }
        }
        if (headers) {
            for (const [k, v] of Object.entries(headers)){
                if (typeof v === "string") {
                    responseHeaders.set(k, v);
                } else {
                    responseHeaders.delete(k);
                    for (const v2 of v){
                        responseHeaders.append(k, v2);
                    }
                }
            }
        }
        const status = typeof arg === "number" ? arg : arg?.status ?? this.#status;
        return createResponseInstance(data, {
            status,
            headers: responseHeaders
        });
    }
    newResponse = (...args)=>this.#newResponse(...args);
    /**
   * `.body()` can return the HTTP response.
   * You can set headers with `.header()` and set HTTP status code with `.status`.
   * This can also be set in `.text()`, `.json()` and so on.
   *
   * @see {@link https://hono.dev/docs/api/context#body}
   *
   * @example
   * ```ts
   * app.get('/welcome', (c) => {
   *   // Set headers
   *   c.header('X-Message', 'Hello!')
   *   c.header('Content-Type', 'text/plain')
   *   // Set HTTP status code
   *   c.status(201)
   *
   *   // Return the response body
   *   return c.body('Thank you for coming')
   * })
   * ```
   */ body = (data, arg, headers)=>this.#newResponse(data, arg, headers);
    /**
   * `.text()` can render text as `Content-Type:text/plain`.
   *
   * @see {@link https://hono.dev/docs/api/context#text}
   *
   * @example
   * ```ts
   * app.get('/say', (c) => {
   *   return c.text('Hello!')
   * })
   * ```
   */ text = (text, arg, headers)=>{
        return !this.#preparedHeaders && !this.#status && !arg && !headers && !this.finalized ? new Response(text) : this.#newResponse(text, arg, setDefaultContentType(TEXT_PLAIN, headers));
    };
    /**
   * `.json()` can render JSON as `Content-Type:application/json`.
   *
   * @see {@link https://hono.dev/docs/api/context#json}
   *
   * @example
   * ```ts
   * app.get('/api', (c) => {
   *   return c.json({ message: 'Hello!' })
   * })
   * ```
   */ json = (object, arg, headers)=>{
        return this.#newResponse(JSON.stringify(object), arg, setDefaultContentType("application/json", headers));
    };
    html = (html, arg, headers)=>{
        const res = (html2)=>this.#newResponse(html2, arg, setDefaultContentType("text/html; charset=UTF-8", headers));
        return typeof html === "object" ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$utils$2f$html$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["resolveCallback"])(html, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$utils$2f$html$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["HtmlEscapedCallbackPhase"].Stringify, false, {}).then(res) : res(html);
    };
    /**
   * `.redirect()` can Redirect, default status code is 302.
   *
   * @see {@link https://hono.dev/docs/api/context#redirect}
   *
   * @example
   * ```ts
   * app.get('/redirect', (c) => {
   *   return c.redirect('/')
   * })
   * app.get('/redirect-permanently', (c) => {
   *   return c.redirect('/', 301)
   * })
   * ```
   */ redirect = (location, status)=>{
        const locationString = String(location);
        this.header("Location", // Multibyes should be encoded
        // eslint-disable-next-line no-control-regex
        !/[^\x00-\xFF]/.test(locationString) ? locationString : encodeURI(locationString));
        return this.newResponse(null, status ?? 302);
    };
    /**
   * `.notFound()` can return the Not Found Response.
   *
   * @see {@link https://hono.dev/docs/api/context#notfound}
   *
   * @example
   * ```ts
   * app.get('/notfound', (c) => {
   *   return c.notFound()
   * })
   * ```
   */ notFound = ()=>{
        this.#notFoundHandler ??= ()=>createResponseInstance();
        return this.#notFoundHandler(this);
    };
};
;
}),"[project]/node_modules/hono/dist/hono-base.js [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "HonoBase",
    ()=>Hono
]);
// src/hono-base.ts
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$compose$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/compose.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$context$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/context.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/router.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$utils$2f$constants$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/utils/constants.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$utils$2f$url$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/utils/url.js [app-route] (ecmascript)");
;
;
;
;
;
var notFoundHandler = (c)=>{
    return c.text("404 Not Found", 404);
};
var errorHandler = (err, c)=>{
    if ("getResponse" in err) {
        const res = err.getResponse();
        return c.newResponse(res.body, res);
    }
    console.error(err);
    return c.text("Internal Server Error", 500);
};
var Hono = class _Hono {
    get;
    post;
    put;
    delete;
    options;
    patch;
    all;
    on;
    use;
    /*
    This class is like an abstract class and does not have a router.
    To use it, inherit the class and implement router in the constructor.
  */ router;
    getPath;
    // Cannot use `#` because it requires visibility at JavaScript runtime.
    _basePath = "/";
    #path = "/";
    routes = [];
    constructor(options = {}){
        const allMethods = [
            ...__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["METHODS"],
            __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["METHOD_NAME_ALL_LOWERCASE"]
        ];
        allMethods.forEach((method)=>{
            this[method] = (args1, ...args)=>{
                if (typeof args1 === "string") {
                    this.#path = args1;
                } else {
                    this.#addRoute(method, this.#path, args1);
                }
                args.forEach((handler)=>{
                    this.#addRoute(method, this.#path, handler);
                });
                return this;
            };
        });
        this.on = (method, path, ...handlers)=>{
            for (const p of [
                path
            ].flat()){
                this.#path = p;
                for (const m of [
                    method
                ].flat()){
                    handlers.map((handler)=>{
                        this.#addRoute(m.toUpperCase(), this.#path, handler);
                    });
                }
            }
            return this;
        };
        this.use = (arg1, ...handlers)=>{
            if (typeof arg1 === "string") {
                this.#path = arg1;
            } else {
                this.#path = "*";
                handlers.unshift(arg1);
            }
            handlers.forEach((handler)=>{
                this.#addRoute(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["METHOD_NAME_ALL"], this.#path, handler);
            });
            return this;
        };
        const { strict, ...optionsWithoutStrict } = options;
        Object.assign(this, optionsWithoutStrict);
        this.getPath = strict ?? true ? options.getPath ?? __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$utils$2f$url$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getPath"] : __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$utils$2f$url$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getPathNoStrict"];
    }
    #clone() {
        const clone = new _Hono({
            router: this.router,
            getPath: this.getPath
        });
        clone.errorHandler = this.errorHandler;
        clone.#notFoundHandler = this.#notFoundHandler;
        clone.routes = this.routes;
        return clone;
    }
    #notFoundHandler = notFoundHandler;
    // Cannot use `#` because it requires visibility at JavaScript runtime.
    errorHandler = errorHandler;
    /**
   * `.route()` allows grouping other Hono instance in routes.
   *
   * @see {@link https://hono.dev/docs/api/routing#grouping}
   *
   * @param {string} path - base Path
   * @param {Hono} app - other Hono instance
   * @returns {Hono} routed Hono instance
   *
   * @example
   * ```ts
   * const app = new Hono()
   * const app2 = new Hono()
   *
   * app2.get("/user", (c) => c.text("user"))
   * app.route("/api", app2) // GET /api/user
   * ```
   */ route(path, app) {
        const subApp = this.basePath(path);
        app.routes.map((r)=>{
            let handler;
            if (app.errorHandler === errorHandler) {
                handler = r.handler;
            } else {
                handler = async (c, next)=>(await (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$compose$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["compose"])([], app.errorHandler)(c, ()=>r.handler(c, next))).res;
                handler[__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$utils$2f$constants$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["COMPOSED_HANDLER"]] = r.handler;
            }
            subApp.#addRoute(r.method, r.path, handler, r.basePath);
        });
        return this;
    }
    /**
   * `.basePath()` allows base paths to be specified.
   *
   * @see {@link https://hono.dev/docs/api/routing#base-path}
   *
   * @param {string} path - base Path
   * @returns {Hono} changed Hono instance
   *
   * @example
   * ```ts
   * const api = new Hono().basePath('/api')
   * ```
   */ basePath(path) {
        const subApp = this.#clone();
        subApp._basePath = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$utils$2f$url$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["mergePath"])(this._basePath, path);
        return subApp;
    }
    /**
   * `.onError()` handles an error and returns a customized Response.
   *
   * @see {@link https://hono.dev/docs/api/hono#error-handling}
   *
   * @param {ErrorHandler} handler - request Handler for error
   * @returns {Hono} changed Hono instance
   *
   * @example
   * ```ts
   * app.onError((err, c) => {
   *   console.error(`${err}`)
   *   return c.text('Custom Error Message', 500)
   * })
   * ```
   */ onError = (handler)=>{
        this.errorHandler = handler;
        return this;
    };
    /**
   * `.notFound()` allows you to customize a Not Found Response.
   *
   * @see {@link https://hono.dev/docs/api/hono#not-found}
   *
   * @param {NotFoundHandler} handler - request handler for not-found
   * @returns {Hono} changed Hono instance
   *
   * @example
   * ```ts
   * app.notFound((c) => {
   *   return c.text('Custom 404 Message', 404)
   * })
   * ```
   */ notFound = (handler)=>{
        this.#notFoundHandler = handler;
        return this;
    };
    /**
   * `.mount()` allows you to mount applications built with other frameworks into your Hono application.
   *
   * @see {@link https://hono.dev/docs/api/hono#mount}
   *
   * @param {string} path - base Path
   * @param {Function} applicationHandler - other Request Handler
   * @param {MountOptions} [options] - options of `.mount()`
   * @returns {Hono} mounted Hono instance
   *
   * @example
   * ```ts
   * import { Router as IttyRouter } from 'itty-router'
   * import { Hono } from 'hono'
   * // Create itty-router application
   * const ittyRouter = IttyRouter()
   * // GET /itty-router/hello
   * ittyRouter.get('/hello', () => new Response('Hello from itty-router'))
   *
   * const app = new Hono()
   * app.mount('/itty-router', ittyRouter.handle)
   * ```
   *
   * @example
   * ```ts
   * const app = new Hono()
   * // Send the request to another application without modification.
   * app.mount('/app', anotherApp, {
   *   replaceRequest: (req) => req,
   * })
   * ```
   */ mount(path, applicationHandler, options) {
        let replaceRequest;
        let optionHandler;
        if (options) {
            if (typeof options === "function") {
                optionHandler = options;
            } else {
                optionHandler = options.optionHandler;
                if (options.replaceRequest === false) {
                    replaceRequest = (request)=>request;
                } else {
                    replaceRequest = options.replaceRequest;
                }
            }
        }
        const getOptions = optionHandler ? (c)=>{
            const options2 = optionHandler(c);
            return Array.isArray(options2) ? options2 : [
                options2
            ];
        } : (c)=>{
            let executionContext = void 0;
            try {
                executionContext = c.executionCtx;
            } catch  {}
            return [
                c.env,
                executionContext
            ];
        };
        replaceRequest ||= (()=>{
            const mergedPath = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$utils$2f$url$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["mergePath"])(this._basePath, path);
            const pathPrefixLength = mergedPath === "/" ? 0 : mergedPath.length;
            return (request)=>{
                const url = new URL(request.url);
                url.pathname = this.getPath(request).slice(pathPrefixLength) || "/";
                return new Request(url, request);
            };
        })();
        const handler = async (c, next)=>{
            const res = await applicationHandler(replaceRequest(c.req.raw), ...getOptions(c));
            if (res) {
                return res;
            }
            await next();
        };
        this.#addRoute(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["METHOD_NAME_ALL"], (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$utils$2f$url$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["mergePath"])(path, "*"), handler);
        return this;
    }
    #addRoute(method, path, handler, baseRoutePath) {
        method = method.toUpperCase();
        path = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$utils$2f$url$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["mergePath"])(this._basePath, path);
        const r = {
            basePath: baseRoutePath !== void 0 ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$utils$2f$url$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["mergePath"])(this._basePath, baseRoutePath) : this._basePath,
            path,
            method,
            handler
        };
        this.router.add(method, path, [
            handler,
            r
        ]);
        this.routes.push(r);
    }
    #handleError(err, c) {
        if (err instanceof Error) {
            return this.errorHandler(err, c);
        }
        throw err;
    }
    #dispatch(request, executionCtx, env, method) {
        if (method === "HEAD") {
            return (async ()=>new Response(null, await this.#dispatch(request, executionCtx, env, "GET")))();
        }
        const path = this.getPath(request, {
            env
        });
        const matchResult = this.router.match(method, path);
        const c = new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$context$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["Context"](request, {
            path,
            matchResult,
            env,
            executionCtx,
            notFoundHandler: this.#notFoundHandler
        });
        if (matchResult[0].length === 1) {
            let res;
            try {
                res = matchResult[0][0][0][0](c, async ()=>{
                    c.res = await this.#notFoundHandler(c);
                });
            } catch (err) {
                return this.#handleError(err, c);
            }
            return res instanceof Promise ? res.then((resolved)=>resolved || (c.finalized ? c.res : this.#notFoundHandler(c))).catch((err)=>this.#handleError(err, c)) : res ?? this.#notFoundHandler(c);
        }
        const composed = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$compose$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["compose"])(matchResult[0], this.errorHandler, this.#notFoundHandler);
        return (async ()=>{
            try {
                const context = await composed(c);
                if (!context.finalized) {
                    throw new Error("Context is not finalized. Did you forget to return a Response object or `await next()`?");
                }
                return context.res;
            } catch (err) {
                return this.#handleError(err, c);
            }
        })();
    }
    /**
   * `.fetch()` will be entry point of your app.
   *
   * @see {@link https://hono.dev/docs/api/hono#fetch}
   *
   * @param {Request} request - request Object of request
   * @param {Env} Env - env Object
   * @param {ExecutionContext} - context of execution
   * @returns {Response | Promise<Response>} response of request
   *
   */ fetch = (request, ...rest)=>{
        return this.#dispatch(request, rest[1], rest[0], request.method);
    };
    /**
   * `.request()` is a useful method for testing.
   * You can pass a URL or pathname to send a GET request.
   * app will return a Response object.
   * ```ts
   * test('GET /hello is ok', async () => {
   *   const res = await app.request('/hello')
   *   expect(res.status).toBe(200)
   * })
   * ```
   * @see https://hono.dev/docs/api/hono#request
   */ request = (input, requestInit, Env, executionCtx)=>{
        if (input instanceof Request) {
            return this.fetch(requestInit ? new Request(input, requestInit) : input, Env, executionCtx);
        }
        input = input.toString();
        return this.fetch(new Request(/^https?:\/\//.test(input) ? input : `http://localhost${(0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$utils$2f$url$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["mergePath"])("/", input)}`, requestInit), Env, executionCtx);
    };
    /**
   * `.fire()` automatically adds a global fetch event listener.
   * This can be useful for environments that adhere to the Service Worker API, such as non-ES module Cloudflare Workers.
   * @deprecated
   * Use `fire` from `hono/service-worker` instead.
   * ```ts
   * import { Hono } from 'hono'
   * import { fire } from 'hono/service-worker'
   *
   * const app = new Hono()
   * // ...
   * fire(app)
   * ```
   * @see https://hono.dev/docs/api/hono#fire
   * @see https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API
   * @see https://developers.cloudflare.com/workers/reference/migrate-to-module-workers/
   */ fire = ()=>{
        addEventListener("fetch", (event)=>{
            event.respondWith(this.#dispatch(event.request, event, void 0, event.request.method));
        });
    };
};
;
}),"[project]/node_modules/hono/dist/hono.js [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "Hono",
    ()=>Hono
]);
// src/hono.ts
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$hono$2d$base$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/hono-base.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2f$reg$2d$exp$2d$router$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/router/reg-exp-router/index.js [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2f$reg$2d$exp$2d$router$2f$router$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/router/reg-exp-router/router.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2f$smart$2d$router$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/router/smart-router/index.js [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2f$smart$2d$router$2f$router$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/router/smart-router/router.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2f$trie$2d$router$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/router/trie-router/index.js [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2f$trie$2d$router$2f$router$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/router/trie-router/router.js [app-route] (ecmascript)");
;
;
;
;
var Hono = class extends __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$hono$2d$base$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["HonoBase"] {
    /**
   * Creates an instance of the Hono class.
   *
   * @param options - Optional configuration options for the Hono instance.
   */ constructor(options = {}){
        super(options);
        this.router = options.router ?? new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2f$smart$2d$router$2f$router$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["SmartRouter"]({
            routers: [
                new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2f$reg$2d$exp$2d$router$2f$router$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["RegExpRouter"](),
                new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2f$trie$2d$router$2f$router$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["TrieRouter"]()
            ]
        });
    }
};
;
}),"[project]/node_modules/hono/dist/http-exception.js [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "HTTPException",
    ()=>HTTPException
]);
// src/http-exception.ts
var HTTPException = class extends Error {
    res;
    status;
    /**
   * Creates an instance of `HTTPException`.
   * @param status - HTTP status code for the exception. Defaults to 500.
   * @param options - Additional options for the exception.
   */ constructor(status = 500, options){
        super(options?.message, {
            cause: options?.cause
        });
        this.res = options?.res;
        this.status = status;
    }
    /**
   * Returns the response object associated with the exception.
   * If a response object is not provided, a new response is created with the error message and status code.
   * @returns The response object.
   */ getResponse() {
        if (this.res) {
            const newResponse = new Response(this.res.body, {
                status: this.status,
                headers: this.res.headers
            });
            return newResponse;
        }
        return new Response(this.message, {
            status: this.status
        });
    }
};
;
}),"[project]/node_modules/hono/dist/index.js [app-route] (ecmascript) <locals>",((__turbopack_context__) => {


__turbopack_context__.s([]);
// src/index.ts
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$hono$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/hono.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$context$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/context.js [app-route] (ecmascript)");
;
;
;
}),"[project]/node_modules/hono/dist/request.js [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "HonoRequest",
    ()=>HonoRequest,
    "cloneRawRequest",
    ()=>cloneRawRequest
]);
// src/request.ts
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$http$2d$exception$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/http-exception.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$request$2f$constants$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/request/constants.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$utils$2f$body$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/utils/body.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$utils$2f$url$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/utils/url.js [app-route] (ecmascript)");
;
;
;
;
var tryDecodeURIComponent = (str)=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$utils$2f$url$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["tryDecode"])(str, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$utils$2f$url$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["decodeURIComponent_"]);
var HonoRequest = class {
    /**
   * `.raw` can get the raw Request object.
   *
   * @see {@link https://hono.dev/docs/api/request#raw}
   *
   * @example
   * ```ts
   * // For Cloudflare Workers
   * app.post('/', async (c) => {
   *   const metadata = c.req.raw.cf?.hostMetadata?
   *   ...
   * })
   * ```
   */ raw;
    #validatedData;
    // Short name of validatedData
    #matchResult;
    routeIndex = 0;
    /**
   * `.path` can get the pathname of the request.
   *
   * @see {@link https://hono.dev/docs/api/request#path}
   *
   * @example
   * ```ts
   * app.get('/about/me', (c) => {
   *   const pathname = c.req.path // `/about/me`
   * })
   * ```
   */ path;
    bodyCache = {};
    constructor(request, path = "/", matchResult = [
        []
    ]){
        this.raw = request;
        this.path = path;
        this.#matchResult = matchResult;
        this.#validatedData = {};
    }
    param(key) {
        return key ? this.#getDecodedParam(key) : this.#getAllDecodedParams();
    }
    #getDecodedParam(key) {
        const paramKey = this.#matchResult[0][this.routeIndex][1][key];
        const param = this.#getParamValue(paramKey);
        return param && /\%/.test(param) ? tryDecodeURIComponent(param) : param;
    }
    #getAllDecodedParams() {
        const decoded = {};
        const keys = Object.keys(this.#matchResult[0][this.routeIndex][1]);
        for (const key of keys){
            const value = this.#getParamValue(this.#matchResult[0][this.routeIndex][1][key]);
            if (value !== void 0) {
                decoded[key] = /\%/.test(value) ? tryDecodeURIComponent(value) : value;
            }
        }
        return decoded;
    }
    #getParamValue(paramKey) {
        return this.#matchResult[1] ? this.#matchResult[1][paramKey] : paramKey;
    }
    query(key) {
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$utils$2f$url$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getQueryParam"])(this.url, key);
    }
    queries(key) {
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$utils$2f$url$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getQueryParams"])(this.url, key);
    }
    header(name) {
        if (name) {
            return this.raw.headers.get(name) ?? void 0;
        }
        const headerData = {};
        this.raw.headers.forEach((value, key)=>{
            headerData[key] = value;
        });
        return headerData;
    }
    async parseBody(options) {
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$utils$2f$body$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["parseBody"])(this, options);
    }
    #cachedBody = (key)=>{
        const { bodyCache, raw } = this;
        const cachedBody = bodyCache[key];
        if (cachedBody) {
            return cachedBody;
        }
        const anyCachedKey = Object.keys(bodyCache)[0];
        if (anyCachedKey) {
            return bodyCache[anyCachedKey].then((body)=>{
                if (anyCachedKey === "json") {
                    body = JSON.stringify(body);
                }
                return new Response(body)[key]();
            });
        }
        return bodyCache[key] = raw[key]();
    };
    /**
   * `.json()` can parse Request body of type `application/json`
   *
   * @see {@link https://hono.dev/docs/api/request#json}
   *
   * @example
   * ```ts
   * app.post('/entry', async (c) => {
   *   const body = await c.req.json()
   * })
   * ```
   */ json() {
        return this.#cachedBody("text").then((text)=>JSON.parse(text));
    }
    /**
   * `.text()` can parse Request body of type `text/plain`
   *
   * @see {@link https://hono.dev/docs/api/request#text}
   *
   * @example
   * ```ts
   * app.post('/entry', async (c) => {
   *   const body = await c.req.text()
   * })
   * ```
   */ text() {
        return this.#cachedBody("text");
    }
    /**
   * `.arrayBuffer()` parse Request body as an `ArrayBuffer`
   *
   * @see {@link https://hono.dev/docs/api/request#arraybuffer}
   *
   * @example
   * ```ts
   * app.post('/entry', async (c) => {
   *   const body = await c.req.arrayBuffer()
   * })
   * ```
   */ arrayBuffer() {
        return this.#cachedBody("arrayBuffer");
    }
    /**
   * `.bytes()` parses the request body as a `Uint8Array`.
   *
   * @see {@link https://hono.dev/docs/api/request#bytes}
   *
   * @example
   * ```ts
   * app.post('/entry', async (c) => {
   *   const body = await c.req.bytes()
   * })
   * ```
   */ bytes() {
        return this.#cachedBody("arrayBuffer").then((buffer)=>new Uint8Array(buffer));
    }
    /**
   * Parses the request body as a `Blob`.
   * @example
   * ```ts
   * app.post('/entry', async (c) => {
   *   const body = await c.req.blob();
   * });
   * ```
   * @see https://hono.dev/docs/api/request#blob
   */ blob() {
        return this.#cachedBody("blob");
    }
    /**
   * Parses the request body as `FormData`.
   * @example
   * ```ts
   * app.post('/entry', async (c) => {
   *   const body = await c.req.formData();
   * });
   * ```
   * @see https://hono.dev/docs/api/request#formdata
   */ formData() {
        return this.#cachedBody("formData");
    }
    /**
   * Adds validated data to the request.
   *
   * @param target - The target of the validation.
   * @param data - The validated data to add.
   */ addValidatedData(target, data) {
        this.#validatedData[target] = data;
    }
    valid(target) {
        return this.#validatedData[target];
    }
    /**
   * `.url()` can get the request url strings.
   *
   * @see {@link https://hono.dev/docs/api/request#url}
   *
   * @example
   * ```ts
   * app.get('/about/me', (c) => {
   *   const url = c.req.url // `http://localhost:8787/about/me`
   *   ...
   * })
   * ```
   */ get url() {
        return this.raw.url;
    }
    /**
   * `.method()` can get the method name of the request.
   *
   * @see {@link https://hono.dev/docs/api/request#method}
   *
   * @example
   * ```ts
   * app.get('/about/me', (c) => {
   *   const method = c.req.method // `GET`
   * })
   * ```
   */ get method() {
        return this.raw.method;
    }
    get [__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$request$2f$constants$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["GET_MATCH_RESULT"]]() {
        return this.#matchResult;
    }
    /**
   * `.matchedRoutes()` can return a matched route in the handler
   *
   * @deprecated
   *
   * Use matchedRoutes helper defined in "hono/route" instead.
   *
   * @see {@link https://hono.dev/docs/api/request#matchedroutes}
   *
   * @example
   * ```ts
   * app.use('*', async function logger(c, next) {
   *   await next()
   *   c.req.matchedRoutes.forEach(({ handler, method, path }, i) => {
   *     const name = handler.name || (handler.length < 2 ? '[handler]' : '[middleware]')
   *     console.log(
   *       method,
   *       ' ',
   *       path,
   *       ' '.repeat(Math.max(10 - path.length, 0)),
   *       name,
   *       i === c.req.routeIndex ? '<- respond from here' : ''
   *     )
   *   })
   * })
   * ```
   */ get matchedRoutes() {
        return this.#matchResult[0].map(([[, route]])=>route);
    }
    /**
   * `routePath()` can retrieve the path registered within the handler
   *
   * @deprecated
   *
   * Use routePath helper defined in "hono/route" instead.
   *
   * @see {@link https://hono.dev/docs/api/request#routepath}
   *
   * @example
   * ```ts
   * app.get('/posts/:id', (c) => {
   *   return c.json({ path: c.req.routePath })
   * })
   * ```
   */ get routePath() {
        return this.#matchResult[0].map(([[, route]])=>route)[this.routeIndex].path;
    }
};
var cloneRawRequest = async (req)=>{
    if (!req.raw.bodyUsed) {
        return req.raw.clone();
    }
    const cacheKey = Object.keys(req.bodyCache)[0];
    if (!cacheKey) {
        throw new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$http$2d$exception$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["HTTPException"](500, {
            message: "Cannot clone request: body was already consumed and not cached. Please use HonoRequest methods (e.g., req.json(), req.text()) instead of consuming req.raw directly."
        });
    }
    const requestInit = {
        body: await req[cacheKey](),
        cache: req.raw.cache,
        credentials: req.raw.credentials,
        headers: req.header(),
        integrity: req.raw.integrity,
        keepalive: req.raw.keepalive,
        method: req.method,
        mode: req.raw.mode,
        redirect: req.raw.redirect,
        referrer: req.raw.referrer,
        referrerPolicy: req.raw.referrerPolicy,
        signal: req.raw.signal
    };
    return new Request(req.url, requestInit);
};
;
}),"[project]/node_modules/hono/dist/request/constants.js [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "GET_MATCH_RESULT",
    ()=>GET_MATCH_RESULT
]);
// src/request/constants.ts
var GET_MATCH_RESULT = /* @__PURE__ */ Symbol();
;
}),"[project]/node_modules/hono/dist/router.js [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "MESSAGE_MATCHER_IS_ALREADY_BUILT",
    ()=>MESSAGE_MATCHER_IS_ALREADY_BUILT,
    "METHODS",
    ()=>METHODS,
    "METHOD_NAME_ALL",
    ()=>METHOD_NAME_ALL,
    "METHOD_NAME_ALL_LOWERCASE",
    ()=>METHOD_NAME_ALL_LOWERCASE,
    "UnsupportedPathError",
    ()=>UnsupportedPathError
]);
// src/router.ts
var METHOD_NAME_ALL = "ALL";
var METHOD_NAME_ALL_LOWERCASE = "all";
var METHODS = [
    "get",
    "post",
    "put",
    "delete",
    "options",
    "patch"
];
var MESSAGE_MATCHER_IS_ALREADY_BUILT = "Can not add a route since the matcher is already built.";
var UnsupportedPathError = class extends Error {
};
;
}),"[project]/node_modules/hono/dist/router/reg-exp-router/index.js [app-route] (ecmascript) <locals>",((__turbopack_context__) => {


__turbopack_context__.s([]);
// src/router/reg-exp-router/index.ts
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2f$reg$2d$exp$2d$router$2f$router$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/router/reg-exp-router/router.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2f$reg$2d$exp$2d$router$2f$prepared$2d$router$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/router/reg-exp-router/prepared-router.js [app-route] (ecmascript)");
;
;
;
}),"[project]/node_modules/hono/dist/router/reg-exp-router/matcher.js [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "emptyParam",
    ()=>emptyParam,
    "match",
    ()=>match
]);
// src/router/reg-exp-router/matcher.ts
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/router.js [app-route] (ecmascript)");
;
var emptyParam = [];
function match(method, path) {
    const matchers = this.buildAllMatchers();
    const match2 = (method2, path2)=>{
        const matcher = matchers[method2] || matchers[__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["METHOD_NAME_ALL"]];
        const staticMatch = matcher[2][path2];
        if (staticMatch) {
            return staticMatch;
        }
        const match3 = path2.match(matcher[0]);
        if (!match3) {
            return [
                [],
                emptyParam
            ];
        }
        const index = match3.indexOf("", 1);
        return [
            matcher[1][index],
            match3
        ];
    };
    this.match = match2;
    return match2(method, path);
}
;
}),"[project]/node_modules/hono/dist/router/reg-exp-router/node.js [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "Node",
    ()=>Node,
    "PATH_ERROR",
    ()=>PATH_ERROR
]);
// src/router/reg-exp-router/node.ts
var LABEL_REG_EXP_STR = "[^/]+";
var ONLY_WILDCARD_REG_EXP_STR = ".*";
var TAIL_WILDCARD_REG_EXP_STR = "(?:|/.*)";
var PATH_ERROR = /* @__PURE__ */ Symbol();
var regExpMetaChars = new Set(".\\+*[^]$()");
function compareKey(a, b) {
    if (a.length === 1) {
        return b.length === 1 ? a < b ? -1 : 1 : -1;
    }
    if (b.length === 1) {
        return 1;
    }
    if (a === ONLY_WILDCARD_REG_EXP_STR || a === TAIL_WILDCARD_REG_EXP_STR) {
        return 1;
    } else if (b === ONLY_WILDCARD_REG_EXP_STR || b === TAIL_WILDCARD_REG_EXP_STR) {
        return -1;
    }
    if (a === LABEL_REG_EXP_STR) {
        return 1;
    } else if (b === LABEL_REG_EXP_STR) {
        return -1;
    }
    return a.length === b.length ? a < b ? -1 : 1 : b.length - a.length;
}
var Node = class _Node {
    #index;
    #varIndex;
    #children = /* @__PURE__ */ Object.create(null);
    insert(tokens, index, paramMap, context, pathErrorCheckOnly) {
        if (tokens.length === 0) {
            if (this.#index !== void 0) {
                throw PATH_ERROR;
            }
            if (pathErrorCheckOnly) {
                return;
            }
            this.#index = index;
            return;
        }
        const [token, ...restTokens] = tokens;
        const pattern = token === "*" ? restTokens.length === 0 ? [
            "",
            "",
            ONLY_WILDCARD_REG_EXP_STR
        ] : [
            "",
            "",
            LABEL_REG_EXP_STR
        ] : token === "/*" ? [
            "",
            "",
            TAIL_WILDCARD_REG_EXP_STR
        ] : token.match(/^\:([^\{\}]+)(?:\{(.+)\})?$/);
        let node;
        if (pattern) {
            const name = pattern[1];
            let regexpStr = pattern[2] || LABEL_REG_EXP_STR;
            if (name && pattern[2]) {
                if (regexpStr === ".*") {
                    throw PATH_ERROR;
                }
                regexpStr = regexpStr.replace(/^\((?!\?:)(?=[^)]+\)$)/, "(?:");
                if (/\((?!\?:)/.test(regexpStr)) {
                    throw PATH_ERROR;
                }
            }
            node = this.#children[regexpStr];
            if (!node) {
                if (Object.keys(this.#children).some((k)=>k !== ONLY_WILDCARD_REG_EXP_STR && k !== TAIL_WILDCARD_REG_EXP_STR)) {
                    throw PATH_ERROR;
                }
                if (pathErrorCheckOnly) {
                    return;
                }
                node = this.#children[regexpStr] = new _Node();
                if (name !== "") {
                    node.#varIndex = context.varIndex++;
                }
            }
            if (!pathErrorCheckOnly && name !== "") {
                paramMap.push([
                    name,
                    node.#varIndex
                ]);
            }
        } else {
            node = this.#children[token];
            if (!node) {
                if (Object.keys(this.#children).some((k)=>k.length > 1 && k !== ONLY_WILDCARD_REG_EXP_STR && k !== TAIL_WILDCARD_REG_EXP_STR)) {
                    throw PATH_ERROR;
                }
                if (pathErrorCheckOnly) {
                    return;
                }
                node = this.#children[token] = new _Node();
            }
        }
        node.insert(restTokens, index, paramMap, context, pathErrorCheckOnly);
    }
    buildRegExpStr() {
        const childKeys = Object.keys(this.#children).sort(compareKey);
        const strList = childKeys.map((k)=>{
            const c = this.#children[k];
            return (typeof c.#varIndex === "number" ? `(${k})@${c.#varIndex}` : regExpMetaChars.has(k) ? `\\${k}` : k) + c.buildRegExpStr();
        });
        if (typeof this.#index === "number") {
            strList.unshift(`#${this.#index}`);
        }
        if (strList.length === 0) {
            return "";
        }
        if (strList.length === 1) {
            return strList[0];
        }
        return "(?:" + strList.join("|") + ")";
    }
};
;
}),"[project]/node_modules/hono/dist/router/reg-exp-router/prepared-router.js [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "PreparedRegExpRouter",
    ()=>PreparedRegExpRouter,
    "buildInitParams",
    ()=>buildInitParams,
    "serializeInitParams",
    ()=>serializeInitParams
]);
// src/router/reg-exp-router/prepared-router.ts
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/router.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2f$reg$2d$exp$2d$router$2f$matcher$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/router/reg-exp-router/matcher.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2f$reg$2d$exp$2d$router$2f$router$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/router/reg-exp-router/router.js [app-route] (ecmascript)");
;
;
;
var PreparedRegExpRouter = class {
    name = "PreparedRegExpRouter";
    #matchers;
    #relocateMap;
    constructor(matchers, relocateMap){
        this.#matchers = matchers;
        this.#relocateMap = relocateMap;
    }
    #addWildcard(method, handlerData) {
        const matcher = this.#matchers[method];
        matcher[1].forEach((list)=>list && list.push(handlerData));
        Object.values(matcher[2]).forEach((list)=>list[0].push(handlerData));
    }
    #addPath(method, path, handler, indexes, map) {
        const matcher = this.#matchers[method];
        if (!map) {
            matcher[2][path][0].push([
                handler,
                {}
            ]);
        } else {
            indexes.forEach((index)=>{
                if (typeof index === "number") {
                    matcher[1][index].push([
                        handler,
                        map
                    ]);
                } else {
                    ;
                    matcher[2][index || path][0].push([
                        handler,
                        map
                    ]);
                }
            });
        }
    }
    add(method, path, handler) {
        if (!this.#matchers[method]) {
            const all = this.#matchers[__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["METHOD_NAME_ALL"]];
            const staticMap = {};
            for(const key in all[2]){
                staticMap[key] = [
                    all[2][key][0].slice(),
                    __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2f$reg$2d$exp$2d$router$2f$matcher$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["emptyParam"]
                ];
            }
            this.#matchers[method] = [
                all[0],
                all[1].map((list)=>Array.isArray(list) ? list.slice() : 0),
                staticMap
            ];
        }
        if (path === "/*" || path === "*") {
            const handlerData = [
                handler,
                {}
            ];
            if (method === __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["METHOD_NAME_ALL"]) {
                for(const m in this.#matchers){
                    this.#addWildcard(m, handlerData);
                }
            } else {
                this.#addWildcard(method, handlerData);
            }
            return;
        }
        const data = this.#relocateMap[path];
        if (!data) {
            throw new Error(`Path ${path} is not registered`);
        }
        for (const [indexes, map] of data){
            if (method === __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["METHOD_NAME_ALL"]) {
                for(const m in this.#matchers){
                    this.#addPath(m, path, handler, indexes, map);
                }
            } else {
                this.#addPath(method, path, handler, indexes, map);
            }
        }
    }
    buildAllMatchers() {
        return this.#matchers;
    }
    match = __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2f$reg$2d$exp$2d$router$2f$matcher$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["match"];
};
var buildInitParams = ({ paths })=>{
    const RegExpRouterWithMatcherExport = class extends __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2f$reg$2d$exp$2d$router$2f$router$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["RegExpRouter"] {
        buildAndExportAllMatchers() {
            return this.buildAllMatchers();
        }
    };
    const router = new RegExpRouterWithMatcherExport();
    for (const path of paths){
        router.add(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["METHOD_NAME_ALL"], path, path);
    }
    const matchers = router.buildAndExportAllMatchers();
    const all = matchers[__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["METHOD_NAME_ALL"]];
    const relocateMap = {};
    for (const path of paths){
        if (path === "/*" || path === "*") {
            continue;
        }
        all[1].forEach((list, i)=>{
            list.forEach(([p, map])=>{
                if (p === path) {
                    if (relocateMap[path]) {
                        relocateMap[path][0][1] = {
                            ...relocateMap[path][0][1],
                            ...map
                        };
                    } else {
                        relocateMap[path] = [
                            [
                                [],
                                map
                            ]
                        ];
                    }
                    if (relocateMap[path][0][0].findIndex((j)=>j === i) === -1) {
                        relocateMap[path][0][0].push(i);
                    }
                }
            });
        });
        for(const path2 in all[2]){
            all[2][path2][0].forEach(([p])=>{
                if (p === path) {
                    relocateMap[path] ||= [
                        [
                            []
                        ]
                    ];
                    const value = path2 === path ? "" : path2;
                    if (relocateMap[path][0][0].findIndex((v)=>v === value) === -1) {
                        relocateMap[path][0][0].push(value);
                    }
                }
            });
        }
    }
    for(let i = 0, len = all[1].length; i < len; i++){
        all[1][i] = all[1][i] ? [] : 0;
    }
    for(const path in all[2]){
        all[2][path][0] = [];
    }
    return [
        matchers,
        relocateMap
    ];
};
var serializeInitParams = ([matchers, relocateMap])=>{
    const matchersStr = JSON.stringify(matchers, (_, value)=>value instanceof RegExp ? `##${value.toString()}##` : value).replace(/"##(.+?)##"/g, (_, str)=>str.replace(/\\\\/g, "\\"));
    const relocateMapStr = JSON.stringify(relocateMap);
    return `[${matchersStr},${relocateMapStr}]`;
};
;
}),"[project]/node_modules/hono/dist/router/reg-exp-router/router.js [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "RegExpRouter",
    ()=>RegExpRouter
]);
// src/router/reg-exp-router/router.ts
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/router.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$utils$2f$url$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/utils/url.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2f$reg$2d$exp$2d$router$2f$matcher$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/router/reg-exp-router/matcher.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2f$reg$2d$exp$2d$router$2f$node$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/router/reg-exp-router/node.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2f$reg$2d$exp$2d$router$2f$trie$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/router/reg-exp-router/trie.js [app-route] (ecmascript)");
;
;
;
;
;
var nullMatcher = [
    /^$/,
    [],
    /* @__PURE__ */ Object.create(null)
];
var wildcardRegExpCache = /* @__PURE__ */ Object.create(null);
function buildWildcardRegExp(path) {
    return wildcardRegExpCache[path] ??= new RegExp(path === "*" ? "" : `^${path.replace(/\/\*$|([.\\+*[^\]$()])/g, (_, metaChar)=>metaChar ? `\\${metaChar}` : "(?:|/.*)")}$`);
}
function clearWildcardRegExpCache() {
    wildcardRegExpCache = /* @__PURE__ */ Object.create(null);
}
function buildMatcherFromPreprocessedRoutes(routes) {
    const trie = new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2f$reg$2d$exp$2d$router$2f$trie$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["Trie"]();
    const handlerData = [];
    if (routes.length === 0) {
        return nullMatcher;
    }
    const routesWithStaticPathFlag = routes.map((route)=>[
            !/\*|\/:/.test(route[0]),
            ...route
        ]).sort(([isStaticA, pathA], [isStaticB, pathB])=>isStaticA ? 1 : isStaticB ? -1 : pathA.length - pathB.length);
    const staticMap = /* @__PURE__ */ Object.create(null);
    for(let i = 0, j = -1, len = routesWithStaticPathFlag.length; i < len; i++){
        const [pathErrorCheckOnly, path, handlers] = routesWithStaticPathFlag[i];
        if (pathErrorCheckOnly) {
            staticMap[path] = [
                handlers.map(([h])=>[
                        h,
                        /* @__PURE__ */ Object.create(null)
                    ]),
                __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2f$reg$2d$exp$2d$router$2f$matcher$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["emptyParam"]
            ];
        } else {
            j++;
        }
        let paramAssoc;
        try {
            paramAssoc = trie.insert(path, j, pathErrorCheckOnly);
        } catch (e) {
            throw e === __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2f$reg$2d$exp$2d$router$2f$node$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["PATH_ERROR"] ? new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["UnsupportedPathError"](path) : e;
        }
        if (pathErrorCheckOnly) {
            continue;
        }
        handlerData[j] = handlers.map(([h, paramCount])=>{
            const paramIndexMap = /* @__PURE__ */ Object.create(null);
            paramCount -= 1;
            for(; paramCount >= 0; paramCount--){
                const [key, value] = paramAssoc[paramCount];
                paramIndexMap[key] = value;
            }
            return [
                h,
                paramIndexMap
            ];
        });
    }
    const [regexp, indexReplacementMap, paramReplacementMap] = trie.buildRegExp();
    for(let i = 0, len = handlerData.length; i < len; i++){
        for(let j = 0, len2 = handlerData[i].length; j < len2; j++){
            const map = handlerData[i][j]?.[1];
            if (!map) {
                continue;
            }
            const keys = Object.keys(map);
            for(let k = 0, len3 = keys.length; k < len3; k++){
                map[keys[k]] = paramReplacementMap[map[keys[k]]];
            }
        }
    }
    const handlerMap = [];
    for(const i in indexReplacementMap){
        handlerMap[i] = handlerData[indexReplacementMap[i]];
    }
    return [
        regexp,
        handlerMap,
        staticMap
    ];
}
function findMiddleware(middleware, path) {
    if (!middleware) {
        return void 0;
    }
    for (const k of Object.keys(middleware).sort((a, b)=>b.length - a.length)){
        if (buildWildcardRegExp(k).test(path)) {
            return [
                ...middleware[k]
            ];
        }
    }
    return void 0;
}
var RegExpRouter = class {
    name = "RegExpRouter";
    #middleware;
    #routes;
    constructor(){
        this.#middleware = {
            [__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["METHOD_NAME_ALL"]]: /* @__PURE__ */ Object.create(null)
        };
        this.#routes = {
            [__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["METHOD_NAME_ALL"]]: /* @__PURE__ */ Object.create(null)
        };
    }
    add(method, path, handler) {
        const middleware = this.#middleware;
        const routes = this.#routes;
        if (!middleware || !routes) {
            throw new Error(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["MESSAGE_MATCHER_IS_ALREADY_BUILT"]);
        }
        if (!middleware[method]) {
            ;
            [
                middleware,
                routes
            ].forEach((handlerMap)=>{
                handlerMap[method] = /* @__PURE__ */ Object.create(null);
                Object.keys(handlerMap[__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["METHOD_NAME_ALL"]]).forEach((p)=>{
                    handlerMap[method][p] = [
                        ...handlerMap[__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["METHOD_NAME_ALL"]][p]
                    ];
                });
            });
        }
        if (path === "/*") {
            path = "*";
        }
        const paramCount = (path.match(/\/:/g) || []).length;
        if (/\*$/.test(path)) {
            const re = buildWildcardRegExp(path);
            if (method === __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["METHOD_NAME_ALL"]) {
                Object.keys(middleware).forEach((m)=>{
                    middleware[m][path] ||= findMiddleware(middleware[m], path) || findMiddleware(middleware[__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["METHOD_NAME_ALL"]], path) || [];
                });
            } else {
                middleware[method][path] ||= findMiddleware(middleware[method], path) || findMiddleware(middleware[__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["METHOD_NAME_ALL"]], path) || [];
            }
            Object.keys(middleware).forEach((m)=>{
                if (method === __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["METHOD_NAME_ALL"] || method === m) {
                    Object.keys(middleware[m]).forEach((p)=>{
                        re.test(p) && middleware[m][p].push([
                            handler,
                            paramCount
                        ]);
                    });
                }
            });
            Object.keys(routes).forEach((m)=>{
                if (method === __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["METHOD_NAME_ALL"] || method === m) {
                    Object.keys(routes[m]).forEach((p)=>re.test(p) && routes[m][p].push([
                            handler,
                            paramCount
                        ]));
                }
            });
            return;
        }
        const paths = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$utils$2f$url$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["checkOptionalParameter"])(path) || [
            path
        ];
        for(let i = 0, len = paths.length; i < len; i++){
            const path2 = paths[i];
            Object.keys(routes).forEach((m)=>{
                if (method === __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["METHOD_NAME_ALL"] || method === m) {
                    routes[m][path2] ||= [
                        ...findMiddleware(middleware[m], path2) || findMiddleware(middleware[__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["METHOD_NAME_ALL"]], path2) || []
                    ];
                    routes[m][path2].push([
                        handler,
                        paramCount - len + i + 1
                    ]);
                }
            });
        }
    }
    match = __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2f$reg$2d$exp$2d$router$2f$matcher$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["match"];
    buildAllMatchers() {
        const matchers = /* @__PURE__ */ Object.create(null);
        Object.keys(this.#routes).concat(Object.keys(this.#middleware)).forEach((method)=>{
            matchers[method] ||= this.#buildMatcher(method);
        });
        this.#middleware = this.#routes = void 0;
        clearWildcardRegExpCache();
        return matchers;
    }
    #buildMatcher(method) {
        const routes = [];
        let hasOwnRoute = method === __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["METHOD_NAME_ALL"];
        [
            this.#middleware,
            this.#routes
        ].forEach((r)=>{
            const ownRoute = r[method] ? Object.keys(r[method]).map((path)=>[
                    path,
                    r[method][path]
                ]) : [];
            if (ownRoute.length !== 0) {
                hasOwnRoute ||= true;
                routes.push(...ownRoute);
            } else if (method !== __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["METHOD_NAME_ALL"]) {
                routes.push(...Object.keys(r[__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["METHOD_NAME_ALL"]]).map((path)=>[
                        path,
                        r[__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["METHOD_NAME_ALL"]][path]
                    ]));
            }
        });
        if (!hasOwnRoute) {
            return null;
        } else {
            return buildMatcherFromPreprocessedRoutes(routes);
        }
    }
};
;
}),"[project]/node_modules/hono/dist/router/reg-exp-router/trie.js [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "Trie",
    ()=>Trie
]);
// src/router/reg-exp-router/trie.ts
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2f$reg$2d$exp$2d$router$2f$node$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/router/reg-exp-router/node.js [app-route] (ecmascript)");
;
var Trie = class {
    #context = {
        varIndex: 0
    };
    #root = new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2f$reg$2d$exp$2d$router$2f$node$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["Node"]();
    insert(path, index, pathErrorCheckOnly) {
        const paramAssoc = [];
        const groups = [];
        for(let i = 0;;){
            let replaced = false;
            path = path.replace(/\{[^}]+\}/g, (m)=>{
                const mark = `@\\${i}`;
                groups[i] = [
                    mark,
                    m
                ];
                i++;
                replaced = true;
                return mark;
            });
            if (!replaced) {
                break;
            }
        }
        const tokens = path.match(/(?::[^\/]+)|(?:\/\*$)|./g) || [];
        for(let i = groups.length - 1; i >= 0; i--){
            const [mark] = groups[i];
            for(let j = tokens.length - 1; j >= 0; j--){
                if (tokens[j].indexOf(mark) !== -1) {
                    tokens[j] = tokens[j].replace(mark, groups[i][1]);
                    break;
                }
            }
        }
        this.#root.insert(tokens, index, paramAssoc, this.#context, pathErrorCheckOnly);
        return paramAssoc;
    }
    buildRegExp() {
        let regexp = this.#root.buildRegExpStr();
        if (regexp === "") {
            return [
                /^$/,
                [],
                []
            ];
        }
        let captureIndex = 0;
        const indexReplacementMap = [];
        const paramReplacementMap = [];
        regexp = regexp.replace(/#(\d+)|@(\d+)|\.\*\$/g, (_, handlerIndex, paramIndex)=>{
            if (handlerIndex !== void 0) {
                indexReplacementMap[++captureIndex] = Number(handlerIndex);
                return "$()";
            }
            if (paramIndex !== void 0) {
                paramReplacementMap[Number(paramIndex)] = ++captureIndex;
                return "";
            }
            return "";
        });
        return [
            new RegExp(`^${regexp}`),
            indexReplacementMap,
            paramReplacementMap
        ];
    }
};
;
}),"[project]/node_modules/hono/dist/router/smart-router/index.js [app-route] (ecmascript) <locals>",((__turbopack_context__) => {


__turbopack_context__.s([]);
// src/router/smart-router/index.ts
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2f$smart$2d$router$2f$router$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/router/smart-router/router.js [app-route] (ecmascript)");
;
;
}),"[project]/node_modules/hono/dist/router/smart-router/router.js [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "SmartRouter",
    ()=>SmartRouter
]);
// src/router/smart-router/router.ts
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/router.js [app-route] (ecmascript)");
;
var SmartRouter = class {
    name = "SmartRouter";
    #routers = [];
    #routes = [];
    constructor(init){
        this.#routers = init.routers;
    }
    add(method, path, handler) {
        if (!this.#routes) {
            throw new Error(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["MESSAGE_MATCHER_IS_ALREADY_BUILT"]);
        }
        this.#routes.push([
            method,
            path,
            handler
        ]);
    }
    match(method, path) {
        if (!this.#routes) {
            throw new Error("Fatal error");
        }
        const routers = this.#routers;
        const routes = this.#routes;
        const len = routers.length;
        let i = 0;
        let res;
        for(; i < len; i++){
            const router = routers[i];
            try {
                for(let i2 = 0, len2 = routes.length; i2 < len2; i2++){
                    router.add(...routes[i2]);
                }
                res = router.match(method, path);
            } catch (e) {
                if (e instanceof __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["UnsupportedPathError"]) {
                    continue;
                }
                throw e;
            }
            this.match = router.match.bind(router);
            this.#routers = [
                router
            ];
            this.#routes = void 0;
            break;
        }
        if (i === len) {
            throw new Error("Fatal error");
        }
        this.name = `SmartRouter + ${this.activeRouter.name}`;
        return res;
    }
    get activeRouter() {
        if (this.#routes || this.#routers.length !== 1) {
            throw new Error("No active router has been determined yet.");
        }
        return this.#routers[0];
    }
};
;
}),"[project]/node_modules/hono/dist/router/trie-router/index.js [app-route] (ecmascript) <locals>",((__turbopack_context__) => {


__turbopack_context__.s([]);
// src/router/trie-router/index.ts
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2f$trie$2d$router$2f$router$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/router/trie-router/router.js [app-route] (ecmascript)");
;
;
}),"[project]/node_modules/hono/dist/router/trie-router/node.js [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "Node",
    ()=>Node
]);
// src/router/trie-router/node.ts
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/router.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$utils$2f$url$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/utils/url.js [app-route] (ecmascript)");
;
;
var emptyParams = /* @__PURE__ */ Object.create(null);
var hasChildren = (children)=>{
    for(const _ in children){
        return true;
    }
    return false;
};
var Node = class _Node {
    #methods;
    #children;
    #patterns;
    #order = 0;
    #params = emptyParams;
    constructor(method, handler, children){
        this.#children = children || /* @__PURE__ */ Object.create(null);
        this.#methods = [];
        if (method && handler) {
            const m = /* @__PURE__ */ Object.create(null);
            m[method] = {
                handler,
                possibleKeys: [],
                score: 0
            };
            this.#methods = [
                m
            ];
        }
        this.#patterns = [];
    }
    insert(method, path, handler) {
        this.#order = ++this.#order;
        let curNode = this;
        const parts = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$utils$2f$url$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["splitRoutingPath"])(path);
        const possibleKeys = [];
        for(let i = 0, len = parts.length; i < len; i++){
            const p = parts[i];
            const nextP = parts[i + 1];
            const pattern = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$utils$2f$url$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getPattern"])(p, nextP);
            const key = Array.isArray(pattern) ? pattern[0] : p;
            if (key in curNode.#children) {
                curNode = curNode.#children[key];
                if (pattern) {
                    possibleKeys.push(pattern[1]);
                }
                continue;
            }
            curNode.#children[key] = new _Node();
            if (pattern) {
                curNode.#patterns.push(pattern);
                possibleKeys.push(pattern[1]);
            }
            curNode = curNode.#children[key];
        }
        curNode.#methods.push({
            [method]: {
                handler,
                possibleKeys: possibleKeys.filter((v, i, a)=>a.indexOf(v) === i),
                score: this.#order
            }
        });
        return curNode;
    }
    #pushHandlerSets(handlerSets, node, method, nodeParams, params) {
        for(let i = 0, len = node.#methods.length; i < len; i++){
            const m = node.#methods[i];
            const handlerSet = m[method] || m[__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["METHOD_NAME_ALL"]];
            const processedSet = {};
            if (handlerSet !== void 0) {
                handlerSet.params = /* @__PURE__ */ Object.create(null);
                handlerSets.push(handlerSet);
                if (nodeParams !== emptyParams || params && params !== emptyParams) {
                    for(let i2 = 0, len2 = handlerSet.possibleKeys.length; i2 < len2; i2++){
                        const key = handlerSet.possibleKeys[i2];
                        const processed = processedSet[handlerSet.score];
                        handlerSet.params[key] = params?.[key] && !processed ? params[key] : nodeParams[key] ?? params?.[key];
                        processedSet[handlerSet.score] = true;
                    }
                }
            }
        }
    }
    search(method, path) {
        const handlerSets = [];
        this.#params = emptyParams;
        const curNode = this;
        let curNodes = [
            curNode
        ];
        const parts = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$utils$2f$url$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["splitPath"])(path);
        const curNodesQueue = [];
        const len = parts.length;
        let partOffsets = null;
        for(let i = 0; i < len; i++){
            const part = parts[i];
            const isLast = i === len - 1;
            const tempNodes = [];
            for(let j = 0, len2 = curNodes.length; j < len2; j++){
                const node = curNodes[j];
                const nextNode = node.#children[part];
                if (nextNode) {
                    nextNode.#params = node.#params;
                    if (isLast) {
                        if (nextNode.#children["*"]) {
                            this.#pushHandlerSets(handlerSets, nextNode.#children["*"], method, node.#params);
                        }
                        this.#pushHandlerSets(handlerSets, nextNode, method, node.#params);
                    } else {
                        tempNodes.push(nextNode);
                    }
                }
                for(let k = 0, len3 = node.#patterns.length; k < len3; k++){
                    const pattern = node.#patterns[k];
                    const params = node.#params === emptyParams ? {} : {
                        ...node.#params
                    };
                    if (pattern === "*") {
                        const astNode = node.#children["*"];
                        if (astNode) {
                            this.#pushHandlerSets(handlerSets, astNode, method, node.#params);
                            astNode.#params = params;
                            tempNodes.push(astNode);
                        }
                        continue;
                    }
                    const [key, name, matcher] = pattern;
                    if (!part && !(matcher instanceof RegExp)) {
                        continue;
                    }
                    const child = node.#children[key];
                    if (matcher instanceof RegExp) {
                        if (partOffsets === null) {
                            partOffsets = new Array(len);
                            let offset = path[0] === "/" ? 1 : 0;
                            for(let p = 0; p < len; p++){
                                partOffsets[p] = offset;
                                offset += parts[p].length + 1;
                            }
                        }
                        const restPathString = path.substring(partOffsets[i]);
                        const m = matcher.exec(restPathString);
                        if (m) {
                            params[name] = m[0];
                            this.#pushHandlerSets(handlerSets, child, method, node.#params, params);
                            if (hasChildren(child.#children)) {
                                child.#params = params;
                                const componentCount = m[0].match(/\//)?.length ?? 0;
                                const targetCurNodes = curNodesQueue[componentCount] ||= [];
                                targetCurNodes.push(child);
                            }
                            continue;
                        }
                    }
                    if (matcher === true || matcher.test(part)) {
                        params[name] = part;
                        if (isLast) {
                            this.#pushHandlerSets(handlerSets, child, method, params, node.#params);
                            if (child.#children["*"]) {
                                this.#pushHandlerSets(handlerSets, child.#children["*"], method, params, node.#params);
                            }
                        } else {
                            child.#params = params;
                            tempNodes.push(child);
                        }
                    }
                }
            }
            const shifted = curNodesQueue.shift();
            curNodes = shifted ? tempNodes.concat(shifted) : tempNodes;
        }
        if (handlerSets.length > 1) {
            handlerSets.sort((a, b)=>{
                return a.score - b.score;
            });
        }
        return [
            handlerSets.map(({ handler, params })=>[
                    handler,
                    params
                ])
        ];
    }
};
;
}),"[project]/node_modules/hono/dist/router/trie-router/router.js [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "TrieRouter",
    ()=>TrieRouter
]);
// src/router/trie-router/router.ts
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$utils$2f$url$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/utils/url.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2f$trie$2d$router$2f$node$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/router/trie-router/node.js [app-route] (ecmascript)");
;
;
var TrieRouter = class {
    name = "TrieRouter";
    #node;
    constructor(){
        this.#node = new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$router$2f$trie$2d$router$2f$node$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["Node"]();
    }
    add(method, path, handler) {
        const results = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$utils$2f$url$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["checkOptionalParameter"])(path);
        if (results) {
            for(let i = 0, len = results.length; i < len; i++){
                this.#node.insert(method, results[i], handler);
            }
            return;
        }
        this.#node.insert(method, path, handler);
    }
    match(method, path) {
        return this.#node.search(method, path);
    }
};
;
}),"[project]/node_modules/hono/dist/utils/body.js [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "parseBody",
    ()=>parseBody
]);
// src/utils/body.ts
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$request$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/hono/dist/request.js [app-route] (ecmascript)");
;
var parseBody = async (request, options = /* @__PURE__ */ Object.create(null))=>{
    const { all = false, dot = false } = options;
    const headers = request instanceof __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$hono$2f$dist$2f$request$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["HonoRequest"] ? request.raw.headers : request.headers;
    const contentType = headers.get("Content-Type");
    if (contentType?.startsWith("multipart/form-data") || contentType?.startsWith("application/x-www-form-urlencoded")) {
        return parseFormData(request, {
            all,
            dot
        });
    }
    return {};
};
async function parseFormData(request, options) {
    const formData = await request.formData();
    if (formData) {
        return convertFormDataToBodyData(formData, options);
    }
    return {};
}
function convertFormDataToBodyData(formData, options) {
    const form = /* @__PURE__ */ Object.create(null);
    formData.forEach((value, key)=>{
        const shouldParseAllValues = options.all || key.endsWith("[]");
        if (!shouldParseAllValues) {
            form[key] = value;
        } else {
            handleParsingAllValues(form, key, value);
        }
    });
    if (options.dot) {
        Object.entries(form).forEach(([key, value])=>{
            const shouldParseDotValues = key.includes(".");
            if (shouldParseDotValues) {
                handleParsingNestedValues(form, key, value);
                delete form[key];
            }
        });
    }
    return form;
}
var handleParsingAllValues = (form, key, value)=>{
    if (form[key] !== void 0) {
        if (Array.isArray(form[key])) {
            ;
            form[key].push(value);
        } else {
            form[key] = [
                form[key],
                value
            ];
        }
    } else {
        if (!key.endsWith("[]")) {
            form[key] = value;
        } else {
            form[key] = [
                value
            ];
        }
    }
};
var handleParsingNestedValues = (form, key, value)=>{
    if (/(?:^|\.)__proto__\./.test(key)) {
        return;
    }
    let nestedForm = form;
    const keys = key.split(".");
    keys.forEach((key2, index)=>{
        if (index === keys.length - 1) {
            nestedForm[key2] = value;
        } else {
            if (!nestedForm[key2] || typeof nestedForm[key2] !== "object" || Array.isArray(nestedForm[key2]) || nestedForm[key2] instanceof File) {
                nestedForm[key2] = /* @__PURE__ */ Object.create(null);
            }
            nestedForm = nestedForm[key2];
        }
    });
};
;
}),"[project]/node_modules/hono/dist/utils/constants.js [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "COMPOSED_HANDLER",
    ()=>COMPOSED_HANDLER
]);
// src/utils/constants.ts
var COMPOSED_HANDLER = "__COMPOSED_HANDLER";
;
}),"[project]/node_modules/hono/dist/utils/html.js [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "HtmlEscapedCallbackPhase",
    ()=>HtmlEscapedCallbackPhase,
    "escapeToBuffer",
    ()=>escapeToBuffer,
    "raw",
    ()=>raw,
    "resolveCallback",
    ()=>resolveCallback,
    "resolveCallbackSync",
    ()=>resolveCallbackSync,
    "stringBufferToString",
    ()=>stringBufferToString
]);
// src/utils/html.ts
var HtmlEscapedCallbackPhase = {
    Stringify: 1,
    BeforeStream: 2,
    Stream: 3
};
var raw = (value, callbacks)=>{
    const escapedString = new String(value);
    escapedString.isEscaped = true;
    escapedString.callbacks = callbacks;
    return escapedString;
};
var escapeRe = /[&<>'"]/;
var stringBufferToString = async (buffer, callbacks)=>{
    let str = "";
    callbacks ||= [];
    const resolvedBuffer = await Promise.all(buffer);
    for(let i = resolvedBuffer.length - 1;; i--){
        str += resolvedBuffer[i];
        i--;
        if (i < 0) {
            break;
        }
        let r = resolvedBuffer[i];
        if (typeof r === "object") {
            callbacks.push(...r.callbacks || []);
        }
        const isEscaped = r.isEscaped;
        r = await (typeof r === "object" ? r.toString() : r);
        if (typeof r === "object") {
            callbacks.push(...r.callbacks || []);
        }
        if (r.isEscaped ?? isEscaped) {
            str += r;
        } else {
            const buf = [
                str
            ];
            escapeToBuffer(r, buf);
            str = buf[0];
        }
    }
    return raw(str, callbacks);
};
var escapeToBuffer = (str, buffer)=>{
    const match = str.search(escapeRe);
    if (match === -1) {
        buffer[0] += str;
        return;
    }
    let escape;
    let index;
    let lastIndex = 0;
    for(index = match; index < str.length; index++){
        switch(str.charCodeAt(index)){
            case 34:
                escape = "&quot;";
                break;
            case 39:
                escape = "&#39;";
                break;
            case 38:
                escape = "&amp;";
                break;
            case 60:
                escape = "&lt;";
                break;
            case 62:
                escape = "&gt;";
                break;
            default:
                continue;
        }
        buffer[0] += str.substring(lastIndex, index) + escape;
        lastIndex = index + 1;
    }
    buffer[0] += str.substring(lastIndex, index);
};
var resolveCallbackSync = (str)=>{
    const callbacks = str.callbacks;
    if (!callbacks?.length) {
        return str;
    }
    const buffer = [
        str
    ];
    const context = {};
    callbacks.forEach((c)=>c({
            phase: HtmlEscapedCallbackPhase.Stringify,
            buffer,
            context
        }));
    return buffer[0];
};
var resolveCallback = async (str, phase, preserveCallbacks, context, buffer)=>{
    if (typeof str === "object" && !(str instanceof String)) {
        if (!(str instanceof Promise)) {
            str = str.toString();
        }
        if (str instanceof Promise) {
            str = await str;
        }
    }
    const callbacks = str.callbacks;
    if (!callbacks?.length) {
        return Promise.resolve(str);
    }
    if (buffer) {
        buffer[0] += str;
    } else {
        buffer = [
            str
        ];
    }
    const resStr = Promise.all(callbacks.map((c)=>c({
            phase,
            buffer,
            context
        }))).then((res)=>Promise.all(res.filter(Boolean).map((str2)=>resolveCallback(str2, phase, false, context, buffer))).then(()=>buffer[0]));
    if (preserveCallbacks) {
        return raw(await resStr, callbacks);
    } else {
        return resStr;
    }
};
;
}),"[project]/node_modules/hono/dist/utils/url.js [app-route] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "checkOptionalParameter",
    ()=>checkOptionalParameter,
    "decodeURIComponent_",
    ()=>decodeURIComponent_,
    "getPath",
    ()=>getPath,
    "getPathNoStrict",
    ()=>getPathNoStrict,
    "getPattern",
    ()=>getPattern,
    "getQueryParam",
    ()=>getQueryParam,
    "getQueryParams",
    ()=>getQueryParams,
    "getQueryStrings",
    ()=>getQueryStrings,
    "mergePath",
    ()=>mergePath,
    "splitPath",
    ()=>splitPath,
    "splitRoutingPath",
    ()=>splitRoutingPath,
    "tryDecode",
    ()=>tryDecode,
    "tryDecodeURI",
    ()=>tryDecodeURI
]);
// src/utils/url.ts
var splitPath = (path)=>{
    const paths = path.split("/");
    if (paths[0] === "") {
        paths.shift();
    }
    return paths;
};
var splitRoutingPath = (routePath)=>{
    const { groups, path } = extractGroupsFromPath(routePath);
    const paths = splitPath(path);
    return replaceGroupMarks(paths, groups);
};
var extractGroupsFromPath = (path)=>{
    const groups = [];
    path = path.replace(/\{[^}]+\}/g, (match, index)=>{
        const mark = `@${index}`;
        groups.push([
            mark,
            match
        ]);
        return mark;
    });
    return {
        groups,
        path
    };
};
var replaceGroupMarks = (paths, groups)=>{
    for(let i = groups.length - 1; i >= 0; i--){
        const [mark] = groups[i];
        for(let j = paths.length - 1; j >= 0; j--){
            if (paths[j].includes(mark)) {
                paths[j] = paths[j].replace(mark, groups[i][1]);
                break;
            }
        }
    }
    return paths;
};
var patternCache = {};
var getPattern = (label, next)=>{
    if (label === "*") {
        return "*";
    }
    const match = label.match(/^\:([^\{\}]+)(?:\{(.+)\})?$/);
    if (match) {
        const cacheKey = `${label}#${next}`;
        if (!patternCache[cacheKey]) {
            if (match[2]) {
                patternCache[cacheKey] = next && next[0] !== ":" && next[0] !== "*" ? [
                    cacheKey,
                    match[1],
                    new RegExp(`^${match[2]}(?=/${next})`)
                ] : [
                    label,
                    match[1],
                    new RegExp(`^${match[2]}$`)
                ];
            } else {
                patternCache[cacheKey] = [
                    label,
                    match[1],
                    true
                ];
            }
        }
        return patternCache[cacheKey];
    }
    return null;
};
var tryDecode = (str, decoder)=>{
    try {
        return decoder(str);
    } catch  {
        return str.replace(/(?:%[0-9A-Fa-f]{2})+/g, (match)=>{
            try {
                return decoder(match);
            } catch  {
                return match;
            }
        });
    }
};
var tryDecodeURI = (str)=>tryDecode(str, decodeURI);
var getPath = (request)=>{
    const url = request.url;
    const start = url.indexOf("/", url.indexOf(":") + 4);
    let i = start;
    for(; i < url.length; i++){
        const charCode = url.charCodeAt(i);
        if (charCode === 37) {
            const queryIndex = url.indexOf("?", i);
            const hashIndex = url.indexOf("#", i);
            const end = queryIndex === -1 ? hashIndex === -1 ? void 0 : hashIndex : hashIndex === -1 ? queryIndex : Math.min(queryIndex, hashIndex);
            const path = url.slice(start, end);
            return tryDecodeURI(path.includes("%25") ? path.replace(/%25/g, "%2525") : path);
        } else if (charCode === 63 || charCode === 35) {
            break;
        }
    }
    return url.slice(start, i);
};
var getQueryStrings = (url)=>{
    const queryIndex = url.indexOf("?", 8);
    return queryIndex === -1 ? "" : "?" + url.slice(queryIndex + 1);
};
var getPathNoStrict = (request)=>{
    const result = getPath(request);
    return result.length > 1 && result.at(-1) === "/" ? result.slice(0, -1) : result;
};
var mergePath = (base, sub, ...rest)=>{
    if (rest.length) {
        sub = mergePath(sub, ...rest);
    }
    return `${base?.[0] === "/" ? "" : "/"}${base}${sub === "/" ? "" : `${base?.at(-1) === "/" ? "" : "/"}${sub?.[0] === "/" ? sub.slice(1) : sub}`}`;
};
var checkOptionalParameter = (path)=>{
    if (path.charCodeAt(path.length - 1) !== 63 || !path.includes(":")) {
        return null;
    }
    const segments = path.split("/");
    const results = [];
    let basePath = "";
    segments.forEach((segment)=>{
        if (segment !== "" && !/\:/.test(segment)) {
            basePath += "/" + segment;
        } else if (/\:/.test(segment)) {
            if (/\?/.test(segment)) {
                if (results.length === 0 && basePath === "") {
                    results.push("/");
                } else {
                    results.push(basePath);
                }
                const optionalSegment = segment.replace("?", "");
                basePath += "/" + optionalSegment;
                results.push(basePath);
            } else {
                basePath += "/" + segment;
            }
        }
    });
    return results.filter((v, i, a)=>a.indexOf(v) === i);
};
var _decodeURI = (value)=>{
    if (!/[%+]/.test(value)) {
        return value;
    }
    if (value.indexOf("+") !== -1) {
        value = value.replace(/\+/g, " ");
    }
    return value.indexOf("%") !== -1 ? tryDecode(value, decodeURIComponent_) : value;
};
var _getQueryParam = (url, key, multiple)=>{
    let encoded;
    if (!multiple && key && !/[%+]/.test(key)) {
        let keyIndex2 = url.indexOf("?", 8);
        if (keyIndex2 === -1) {
            return void 0;
        }
        if (!url.startsWith(key, keyIndex2 + 1)) {
            keyIndex2 = url.indexOf(`&${key}`, keyIndex2 + 1);
        }
        while(keyIndex2 !== -1){
            const trailingKeyCode = url.charCodeAt(keyIndex2 + key.length + 1);
            if (trailingKeyCode === 61) {
                const valueIndex = keyIndex2 + key.length + 2;
                const endIndex = url.indexOf("&", valueIndex);
                return _decodeURI(url.slice(valueIndex, endIndex === -1 ? void 0 : endIndex));
            } else if (trailingKeyCode == 38 || isNaN(trailingKeyCode)) {
                return "";
            }
            keyIndex2 = url.indexOf(`&${key}`, keyIndex2 + 1);
        }
        encoded = /[%+]/.test(url);
        if (!encoded) {
            return void 0;
        }
    }
    const results = {};
    encoded ??= /[%+]/.test(url);
    let keyIndex = url.indexOf("?", 8);
    while(keyIndex !== -1){
        const nextKeyIndex = url.indexOf("&", keyIndex + 1);
        let valueIndex = url.indexOf("=", keyIndex);
        if (valueIndex > nextKeyIndex && nextKeyIndex !== -1) {
            valueIndex = -1;
        }
        let name = url.slice(keyIndex + 1, valueIndex === -1 ? nextKeyIndex === -1 ? void 0 : nextKeyIndex : valueIndex);
        if (encoded) {
            name = _decodeURI(name);
        }
        keyIndex = nextKeyIndex;
        if (name === "") {
            continue;
        }
        let value;
        if (valueIndex === -1) {
            value = "";
        } else {
            value = url.slice(valueIndex + 1, nextKeyIndex === -1 ? void 0 : nextKeyIndex);
            if (encoded) {
                value = _decodeURI(value);
            }
        }
        if (multiple) {
            if (!(results[name] && Array.isArray(results[name]))) {
                results[name] = [];
            }
            ;
            results[name].push(value);
        } else {
            results[name] ??= value;
        }
    }
    return key ? results[key] : results;
};
var getQueryParam = _getQueryParam;
var getQueryParams = (url, key)=>{
    return _getQueryParam(url, key, true);
};
var decodeURIComponent_ = decodeURIComponent;
;
})];})()

//# sourceMappingURL=%5Broot-of-the-server%5D__1xjqe7xv9iquo._.js.map