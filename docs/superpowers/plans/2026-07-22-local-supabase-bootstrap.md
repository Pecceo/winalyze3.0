# Local Supabase Bootstrap Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restore the local Expo public Supabase configuration so `bootstrapEnv()` succeeds without weakening runtime validation or committing concrete environment values.

**Architecture:** Keep the existing bootstrap schema and Expo `extra` forwarding unchanged. Supply the required project URL and publishable key through the repository-approved, gitignored `.env.local`, using the last known public client configuration from Git history only after validating it against Supabase.

**Tech Stack:** Expo SDK 54, React Native, TypeScript, Zod, Supabase, Jest

## Global Constraints

- Do not add a Supabase secret key or legacy `service_role` key to any client environment.
- Do not place concrete runtime values in tracked `.env.*` files.
- Do not weaken `src/core/config/env.ts`; missing release configuration must continue to fail explicitly.
- Do not print URL/key values in verification output.
- Preserve all pre-existing working-tree changes.

---

### Task 1: Restore local runtime configuration

**Files:**

- Create: `.env.local`
- Verify: `src/core/config/__tests__/env.bootstrap.test.ts`
- No production-code modifications

**Interfaces:**

- Consumes: Expo CLI standard `.env.local` loading and the public client assignments stored in `d10cbc7c:.env.development`
- Produces: `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `expoConfig.extra`

- [x] **Step 1: Run the presence-only RED check**

```bash
npx expo config --type public --json | node -e "let s=''; process.stdin.on('data',d=>s+=d); process.stdin.on('end',()=>{const c=JSON.parse(s); const e=c.extra||{}; for (const k of ['EXPO_PUBLIC_SUPABASE_URL','EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY']) console.log(k+':'+(typeof e[k]==='string'&&e[k].length>0?'present':'missing'));})"
```

Expected before the fix: both entries report `missing`.

- [x] **Step 2: Validate the last known public client configuration**

Read the two active assignments from the immutable Git object below, strip surrounding quotes in memory, and request `/auth/v1/settings` with the publishable key in the `apikey` header. Emit only the HTTP status.

```bash
node -e "const cp=require('child_process'); const env={...process.env,GIT_OPTIONAL_LOCKS:'0',GIT_DIR:'/mnt/c/winalyze/.git/worktrees/winalyze-launch-implementation',GIT_WORK_TREE:'/mnt/c/winalyze/.worktrees/winalyze-launch-implementation'}; const s=cp.execFileSync('git',['show','d10cbc7c:.env.development'],{env,encoding:'utf8'}); const clean=v=>/^(['\"]).*\1$/.test(v)?v.slice(1,-1):v; const vals=Object.fromEntries(s.split(/\r?\n/).map(l=>l.match(/^\s*(EXPO_PUBLIC_SUPABASE_(?:URL|PUBLISHABLE_KEY))\s*=\s*(.+?)\s*$/)).filter(Boolean).map(m=>[m[1],clean(m[2])])); const status=cp.execFileSync('curl',['-sS','-o','/dev/null','-w','%{http_code}','-H','apikey: '+vals.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,vals.EXPO_PUBLIC_SUPABASE_URL+'/auth/v1/settings'],{encoding:'utf8'}).trim(); console.log('supabase_auth_settings_status='+status); if(status!=='200') process.exitCode=1;"
```

Expected: `supabase_auth_settings_status=200`.

- [x] **Step 3: Add the ignored local env file**

Use this `functions.exec` script so the concrete public values pass directly from the immutable Git object to `apply_patch` without being printed:

```javascript
const history = await tools.exec_command({
  cmd: 'GIT_OPTIONAL_LOCKS=0 GIT_DIR=/mnt/c/winalyze/.git/worktrees/winalyze-launch-implementation GIT_WORK_TREE=/mnt/c/winalyze/.worktrees/winalyze-launch-implementation git show d10cbc7c:.env.development',
  workdir: '/mnt/c/winalyze/.worktrees/winalyze-launch-implementation',
});
const clean = (value) => (/^(['\"]).*\1$/.test(value) ? value.slice(1, -1) : value);
const values = Object.fromEntries(
  history.output
    .split(/\r?\n/)
    .map((line) => line.match(/^\s*(EXPO_PUBLIC_SUPABASE_(?:URL|PUBLISHABLE_KEY))\s*=\s*(.+?)\s*$/))
    .filter(Boolean)
    .map((match) => [match[1], clean(match[2])]),
);
const patch = `*** Begin Patch
*** Add File: /mnt/c/winalyze/.worktrees/winalyze-launch-implementation/.env.local
+EXPO_PUBLIC_SUPABASE_URL=${values.EXPO_PUBLIC_SUPABASE_URL}
+EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=${values.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY}
*** End Patch`;
await tools.apply_patch(patch);
```

- [x] **Step 4: Run the presence-only GREEN check**

```bash
npx expo config --type public --json | node -e "let s=''; process.stdin.on('data',d=>s+=d); process.stdin.on('end',()=>{const c=JSON.parse(s); const e=c.extra||{}; for (const k of ['EXPO_PUBLIC_SUPABASE_URL','EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY']) console.log(k+':'+(typeof e[k]==='string'&&e[k].length>0?'present':'missing'));})"
```

Expected after the fix: both entries report `present`.

- [x] **Step 5: Run the focused bootstrap regression test**

```bash
npx jest --config jest.config.cjs --runInBand src/core/config/__tests__/env.bootstrap.test.ts
```

Expected: the focused suite passes.

- [x] **Step 6: Restart Metro with a clean cache**

```bash
npm run start-clear -- --port 8082
```

Expected: Expo reports that it loaded/exported the two required public variables and reaches `Metro waiting` on the isolated verification port. Stop that verification server with Ctrl+C, then reload the user's existing app/Metro session. Do not commit `.env.local`.
