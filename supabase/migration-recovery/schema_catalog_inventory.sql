-- Read-only, OID-independent catalog snapshot for production/history/full replay comparison.
-- Definition bodies are represented by stable hashes; names, signatures and security flags remain visible.
select jsonb_build_object(
  'environment', jsonb_build_object(
    'database', current_database(),
    'server_version', current_setting('server_version'),
    'server_version_num', current_setting('server_version_num'),
    'database_search_path', current_setting('search_path')
  ),
  'catalog', jsonb_build_object(
  'schemas', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'name', n.nspname,
      'owner', pg_get_userbyid(n.nspowner),
      'acl', case when n.nspacl is null then null else (
        select coalesce(jsonb_agg(jsonb_build_object(
          'grantee', case when x.grantee = 0 then 'PUBLIC' else grantee.rolname end,
          'grantor', grantor.rolname,
          'privilege', x.privilege_type,
          'grantable', x.is_grantable
        ) order by case when x.grantee = 0 then 'PUBLIC' else grantee.rolname end, grantor.rolname, x.privilege_type, x.is_grantable), '[]'::jsonb)
        from aclexplode(n.nspacl) x
        left join pg_roles grantee on grantee.oid = x.grantee
        join pg_roles grantor on grantor.oid = x.grantor
      ) end
    ) order by n.nspname), '[]'::jsonb)
    from pg_namespace n
    where n.nspname !~ '^pg_' and n.nspname <> 'information_schema'
  ),
  'relations', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'schema', n.nspname,
      'name', c.relname,
      'kind', c.relkind,
      'owner', pg_get_userbyid(c.relowner),
      'rls_enabled', c.relrowsecurity,
      'rls_forced', c.relforcerowsecurity,
      'persistence', c.relpersistence,
      'is_partition', c.relispartition,
      'partition_key', case when c.relkind = 'p' then pg_get_partkeydef(c.oid) else null end,
      'partition_bound_hash', case when c.relispartition then encode(extensions.digest(convert_to(pg_get_expr(c.relpartbound, c.oid), 'UTF8'), 'sha256'), 'hex') else null end,
      'definition_hash', case when c.relkind in ('v','m') then encode(extensions.digest(convert_to(pg_get_viewdef(c.oid, true), 'UTF8'), 'sha256'), 'hex') else null end,
      'options', case when c.reloptions is null then null else (select coalesce(jsonb_agg(option order by option), '[]'::jsonb) from unnest(c.reloptions) option) end,
      'acl', case when c.relacl is null then null else (
        select coalesce(jsonb_agg(jsonb_build_object(
          'grantee', case when x.grantee = 0 then 'PUBLIC' else grantee.rolname end,
          'grantor', grantor.rolname,
          'privilege', x.privilege_type,
          'grantable', x.is_grantable
        ) order by case when x.grantee = 0 then 'PUBLIC' else grantee.rolname end, grantor.rolname, x.privilege_type, x.is_grantable), '[]'::jsonb)
        from aclexplode(c.relacl) x
        left join pg_roles grantee on grantee.oid = x.grantee
        join pg_roles grantor on grantor.oid = x.grantor
      ) end
    ) order by n.nspname, c.relname), '[]'::jsonb)
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname !~ '^pg_' and n.nspname <> 'information_schema'
      and c.relkind in ('r','p','v','m','f','S','c')
  ),
  'columns', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'schema', n.nspname,
      'relation', c.relname,
      'name', a.attname,
      'position', a.attnum,
      'type', format_type(a.atttypid, a.atttypmod),
      'collation', case when a.attcollation = 0 then null else format('%I.%I', col_ns.nspname, col.collname) end,
      'acl', case when a.attacl is null then null else (
        select coalesce(jsonb_agg(jsonb_build_object(
          'grantee', case when x.grantee = 0 then 'PUBLIC' else grantee.rolname end,
          'grantor', grantor.rolname,
          'privilege', x.privilege_type,
          'grantable', x.is_grantable
        ) order by case when x.grantee = 0 then 'PUBLIC' else grantee.rolname end, grantor.rolname, x.privilege_type, x.is_grantable), '[]'::jsonb)
        from aclexplode(a.attacl) x
        left join pg_roles grantee on grantee.oid = x.grantee
        join pg_roles grantor on grantor.oid = x.grantor
      ) end,
      'not_null', a.attnotnull,
      'identity', a.attidentity,
      'generated', a.attgenerated,
      'default_hash', case when ad.oid is null then null else encode(extensions.digest(convert_to(pg_get_expr(ad.adbin, ad.adrelid), 'UTF8'), 'sha256'), 'hex') end
    ) order by n.nspname, c.relname, a.attnum), '[]'::jsonb)
    from pg_attribute a
    join pg_class c on c.oid = a.attrelid
    join pg_namespace n on n.oid = c.relnamespace
    left join pg_collation col on col.oid = a.attcollation
    left join pg_namespace col_ns on col_ns.oid = col.collnamespace
    left join pg_attrdef ad on ad.adrelid = c.oid and ad.adnum = a.attnum
    where n.nspname !~ '^pg_' and n.nspname <> 'information_schema'
      and c.relkind in ('r','p','v','m','f','c') and a.attnum > 0 and not a.attisdropped
  ),
  'collations', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'schema', n.nspname,
      'name', c.collname,
      'owner', pg_get_userbyid(c.collowner),
      'provider', c.collprovider,
      'deterministic', c.collisdeterministic,
      'encoding', c.collencoding,
      'collate', c.collcollate,
      'ctype', c.collctype,
      'locale', c.colllocale,
      'icu_rules', c.collicurules,
      'version', c.collversion
    ) order by n.nspname, c.collname), '[]'::jsonb)
    from pg_collation c join pg_namespace n on n.oid = c.collnamespace
    where n.nspname !~ '^pg_' and n.nspname <> 'information_schema'
  ),
  'types', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'schema', n.nspname,
      'name', t.typname,
      'kind', t.typtype,
      'owner', pg_get_userbyid(t.typowner),
      'type', format_type(t.oid, null),
      'acl', case when t.typacl is null then null else (
        select coalesce(jsonb_agg(jsonb_build_object(
          'grantee', case when x.grantee = 0 then 'PUBLIC' else grantee.rolname end,
          'grantor', grantor.rolname,
          'privilege', x.privilege_type,
          'grantable', x.is_grantable
        ) order by case when x.grantee = 0 then 'PUBLIC' else grantee.rolname end, grantor.rolname, x.privilege_type, x.is_grantable), '[]'::jsonb)
        from aclexplode(t.typacl) x
        left join pg_roles grantee on grantee.oid = x.grantee
        join pg_roles grantor on grantor.oid = x.grantor
      ) end,
      'base_type', case when t.typbasetype = 0 then null else format_type(t.typbasetype, t.typtypmod) end,
      'not_null', t.typnotnull,
      'default_hash', case when t.typdefaultbin is null then null else encode(extensions.digest(convert_to(pg_get_expr(t.typdefaultbin, 0), 'UTF8'), 'sha256'), 'hex') end,
      'enum_labels', case when t.typtype = 'e' then (select coalesce(jsonb_agg(e.enumlabel order by e.enumsortorder), '[]'::jsonb) from pg_enum e where e.enumtypid = t.oid) else null end,
      'range_type', case when r.rngtypid is null then null else format_type(r.rngtypid, null) end,
      'range_subtype', case when r.rngtypid is null then null else format_type(r.rngsubtype, null) end,
      'range_collation', case when r.rngtypid is null or r.rngcollation = 0 then null else (select format('%I.%I', coll_ns.nspname, coll.collname) from pg_collation coll join pg_namespace coll_ns on coll_ns.oid = coll.collnamespace where coll.oid = r.rngcollation) end,
      'range_canonical_function', case when r.rngtypid is null or r.rngcanonical = 0 then null else (select format('%I.%I(%s)', fn_ns.nspname, fn.proname, pg_get_function_identity_arguments(fn.oid)) from pg_proc fn join pg_namespace fn_ns on fn_ns.oid = fn.pronamespace where fn.oid = r.rngcanonical) end,
      'range_subtype_diff_function', case when r.rngtypid is null or r.rngsubdiff = 0 then null else (select format('%I.%I(%s)', fn_ns.nspname, fn.proname, pg_get_function_identity_arguments(fn.oid)) from pg_proc fn join pg_namespace fn_ns on fn_ns.oid = fn.pronamespace where fn.oid = r.rngsubdiff) end,
      'composite_attributes', case when t.typtype = 'c' then (select coalesce(jsonb_agg(jsonb_build_array(a.attname, format_type(a.atttypid, a.atttypmod), a.attnotnull) order by a.attnum), '[]'::jsonb) from pg_attribute a where a.attrelid = t.typrelid and a.attnum > 0 and not a.attisdropped) else null end
    ) order by n.nspname, t.typname), '[]'::jsonb)
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    left join pg_range r on r.rngtypid = t.oid or r.rngmultitypid = t.oid
    where n.nspname !~ '^pg_' and n.nspname <> 'information_schema'
      and t.typtype <> 'p'
      and (t.typrelid = 0 or exists (select 1 from pg_class c where c.oid = t.typrelid and c.relkind = 'c'))
  ),
  'constraints', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'schema', coalesce(n.nspname, type_ns.nspname),
      'relation', coalesce(c.relname, typ.typname),
      'name', con.conname,
      'type', con.contype,
      'definition_hash', encode(extensions.digest(convert_to(pg_get_constraintdef(con.oid, true), 'UTF8'), 'sha256'), 'hex'),
      'validated', con.convalidated
    ) order by coalesce(n.nspname, type_ns.nspname), coalesce(c.relname, typ.typname), con.conname), '[]'::jsonb)
    from pg_constraint con
    left join pg_class c on c.oid = con.conrelid
    left join pg_namespace n on n.oid = c.relnamespace
    left join pg_type typ on typ.oid = con.contypid
    left join pg_namespace type_ns on type_ns.oid = typ.typnamespace
    where coalesce(n.nspname, type_ns.nspname) !~ '^pg_'
      and coalesce(n.nspname, type_ns.nspname) <> 'information_schema'
  ),
  'indexes', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'schema', n.nspname,
      'relation', c.relname,
      'name', idx.relname,
      'definition_hash', encode(extensions.digest(convert_to(pg_get_indexdef(i.indexrelid), 'UTF8'), 'sha256'), 'hex'),
      'valid', i.indisvalid,
      'ready', i.indisready
    ) order by n.nspname, c.relname, idx.relname), '[]'::jsonb)
    from pg_index i
    join pg_class c on c.oid = i.indrelid
    join pg_class idx on idx.oid = i.indexrelid
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname !~ '^pg_' and n.nspname <> 'information_schema'
  ),
  'sequences', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'schema', n.nspname,
      'name', c.relname,
      'owner', pg_get_userbyid(c.relowner),
      'data_type', format_type(s.seqtypid, null),
      'start_value', s.seqstart::text,
      'increment', s.seqincrement::text,
      'minimum', s.seqmin::text,
      'maximum', s.seqmax::text,
      'cache', s.seqcache::text,
      'cycle', s.seqcycle
    ) order by n.nspname, c.relname), '[]'::jsonb)
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    join pg_sequence s on s.seqrelid = c.oid
    where n.nspname !~ '^pg_' and n.nspname <> 'information_schema'
  ),
  'partitioning', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'parent_schema', parent_ns.nspname,
      'parent_relation', parent.relname,
      'child_schema', child_ns.nspname,
      'child_relation', child.relname,
      'is_partition', child.relispartition,
      'bound_hash', case when child.relispartition then encode(extensions.digest(convert_to(pg_get_expr(child.relpartbound, child.oid), 'UTF8'), 'sha256'), 'hex') else null end
    ) order by parent_ns.nspname, parent.relname, child_ns.nspname, child.relname), '[]'::jsonb)
    from pg_inherits i
    join pg_class parent on parent.oid = i.inhparent
    join pg_namespace parent_ns on parent_ns.oid = parent.relnamespace
    join pg_class child on child.oid = i.inhrelid
    join pg_namespace child_ns on child_ns.oid = child.relnamespace
    where parent_ns.nspname !~ '^pg_' and parent_ns.nspname <> 'information_schema'
      and child_ns.nspname !~ '^pg_' and child_ns.nspname <> 'information_schema'
  ),
  'functions', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'schema', n.nspname,
      'name', p.proname,
      'signature', format('%I.%I(%s)', n.nspname, p.proname, pg_get_function_identity_arguments(p.oid)),
      'language', l.lanname,
      'owner', pg_get_userbyid(p.proowner),
      'kind', p.prokind,
      'return_type', format_type(p.prorettype, null),
      'returns_set', p.proretset,
      'security_definer', p.prosecdef,
      'leakproof', p.proleakproof,
      'strict', p.proisstrict,
      'volatility', p.provolatile,
      'parallel', p.proparallel,
      'config', case when p.proconfig is null then null else (select coalesce(jsonb_agg(setting order by setting), '[]'::jsonb) from unnest(p.proconfig) setting) end,
      'acl', case when p.proacl is null then null else (
        select coalesce(jsonb_agg(jsonb_build_object(
          'grantee', case when x.grantee = 0 then 'PUBLIC' else grantee.rolname end,
          'grantor', grantor.rolname,
          'privilege', x.privilege_type,
          'grantable', x.is_grantable
        ) order by case when x.grantee = 0 then 'PUBLIC' else grantee.rolname end, grantor.rolname, x.privilege_type, x.is_grantable), '[]'::jsonb)
        from aclexplode(p.proacl) x
        left join pg_roles grantee on grantee.oid = x.grantee
        join pg_roles grantor on grantor.oid = x.grantor
      ) end,
      'aggregate_definition', aggregate_meta.definition,
      'definition_hash', case
        when p.prokind = 'a' then encode(extensions.digest(convert_to(aggregate_meta.definition::text, 'UTF8'), 'sha256'), 'hex')
        else encode(extensions.digest(convert_to(pg_get_functiondef(p.oid), 'UTF8'), 'sha256'), 'hex')
      end
    ) order by n.nspname, p.proname, pg_get_function_identity_arguments(p.oid)), '[]'::jsonb)
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    join pg_language l on l.oid = p.prolang
    left join lateral (
      select jsonb_build_object(
        'kind', a.aggkind,
        'direct_argument_count', a.aggnumdirectargs,
        'transition_function', (select format('%I.%I(%s)', fn_ns.nspname, fn.proname, pg_get_function_identity_arguments(fn.oid)) from pg_proc fn join pg_namespace fn_ns on fn_ns.oid = fn.pronamespace where fn.oid = a.aggtransfn),
        'final_function', (select format('%I.%I(%s)', fn_ns.nspname, fn.proname, pg_get_function_identity_arguments(fn.oid)) from pg_proc fn join pg_namespace fn_ns on fn_ns.oid = fn.pronamespace where fn.oid = a.aggfinalfn),
        'combine_function', (select format('%I.%I(%s)', fn_ns.nspname, fn.proname, pg_get_function_identity_arguments(fn.oid)) from pg_proc fn join pg_namespace fn_ns on fn_ns.oid = fn.pronamespace where fn.oid = a.aggcombinefn),
        'serialize_function', (select format('%I.%I(%s)', fn_ns.nspname, fn.proname, pg_get_function_identity_arguments(fn.oid)) from pg_proc fn join pg_namespace fn_ns on fn_ns.oid = fn.pronamespace where fn.oid = a.aggserialfn),
        'deserialize_function', (select format('%I.%I(%s)', fn_ns.nspname, fn.proname, pg_get_function_identity_arguments(fn.oid)) from pg_proc fn join pg_namespace fn_ns on fn_ns.oid = fn.pronamespace where fn.oid = a.aggdeserialfn),
        'moving_transition_function', (select format('%I.%I(%s)', fn_ns.nspname, fn.proname, pg_get_function_identity_arguments(fn.oid)) from pg_proc fn join pg_namespace fn_ns on fn_ns.oid = fn.pronamespace where fn.oid = a.aggmtransfn),
        'moving_inverse_transition_function', (select format('%I.%I(%s)', fn_ns.nspname, fn.proname, pg_get_function_identity_arguments(fn.oid)) from pg_proc fn join pg_namespace fn_ns on fn_ns.oid = fn.pronamespace where fn.oid = a.aggminvtransfn),
        'moving_final_function', (select format('%I.%I(%s)', fn_ns.nspname, fn.proname, pg_get_function_identity_arguments(fn.oid)) from pg_proc fn join pg_namespace fn_ns on fn_ns.oid = fn.pronamespace where fn.oid = a.aggmfinalfn),
        'final_extra_arguments', a.aggfinalextra,
        'moving_final_extra_arguments', a.aggmfinalextra,
        'final_modify', a.aggfinalmodify,
        'moving_final_modify', a.aggmfinalmodify,
        'sort_operator', (select format('%I.%I(%s,%s)', op_ns.nspname, op.oprname, format_type(op.oprleft, null), format_type(op.oprright, null)) from pg_operator op join pg_namespace op_ns on op_ns.oid = op.oprnamespace where op.oid = a.aggsortop),
        'transition_type', format_type(a.aggtranstype, null),
        'transition_space', a.aggtransspace,
        'moving_transition_type', format_type(a.aggmtranstype, null),
        'moving_transition_space', a.aggmtransspace,
        'initial_value', a.agginitval,
        'moving_initial_value', a.aggminitval
      ) as definition
      from pg_aggregate a
      where a.aggfnoid = p.oid
    ) aggregate_meta on p.prokind = 'a'
    where n.nspname !~ '^pg_' and n.nspname <> 'information_schema'
  ),
  'triggers', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'schema', n.nspname,
      'relation', c.relname,
      'name', t.tgname,
      'enabled', t.tgenabled,
      'function', format('%I.%I(%s)', fn_ns.nspname, fn.proname, pg_get_function_identity_arguments(fn.oid)),
      'internal', t.tgisinternal,
      'definition_hash', encode(extensions.digest(convert_to(pg_get_triggerdef(t.oid, true), 'UTF8'), 'sha256'), 'hex')
    ) order by n.nspname, c.relname, t.tgname), '[]'::jsonb)
    from pg_trigger t
    join pg_class c on c.oid = t.tgrelid
    join pg_namespace n on n.oid = c.relnamespace
    join pg_proc fn on fn.oid = t.tgfoid
    join pg_namespace fn_ns on fn_ns.oid = fn.pronamespace
    where n.nspname !~ '^pg_' and n.nspname <> 'information_schema'
  ),
  'policies', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'schema', n.nspname,
      'relation', c.relname,
      'name', p.polname,
      'command', p.polcmd,
      'permissive', p.polpermissive,
      'roles', (select coalesce(jsonb_agg(case when pr.role_oid = 0 then 'PUBLIC' else r.rolname end order by case when pr.role_oid = 0 then 'PUBLIC' else r.rolname end), '[]'::jsonb) from unnest(p.polroles) pr(role_oid) left join pg_roles r on r.oid = pr.role_oid),
      'using_hash', case when p.polqual is null then null else encode(extensions.digest(convert_to(pg_get_expr(p.polqual, p.polrelid), 'UTF8'), 'sha256'), 'hex') end,
      'check_hash', case when p.polwithcheck is null then null else encode(extensions.digest(convert_to(pg_get_expr(p.polwithcheck, p.polrelid), 'UTF8'), 'sha256'), 'hex') end
    ) order by n.nspname, c.relname, p.polname), '[]'::jsonb)
    from pg_policy p
    join pg_class c on c.oid = p.polrelid
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname !~ '^pg_' and n.nspname <> 'information_schema'
  ),
  'roles', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'name', rolname,
      'login', rolcanlogin,
      'inherit', rolinherit,
      'superuser', rolsuper,
      'create_db', rolcreatedb,
      'create_role', rolcreaterole,
      'connection_limit', rolconnlimit,
      'replication', rolreplication,
      'bypass_rls', rolbypassrls,
      'valid_until', rolvaliduntil,
      'config', case when rolconfig is null then null else (select coalesce(jsonb_agg(setting order by setting), '[]'::jsonb) from unnest(rolconfig) setting) end
    ) order by rolname), '[]'::jsonb)
    from pg_roles
  ),
  'memberships', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'role', parent.rolname,
      'member', child.rolname,
      'admin_option', m.admin_option,
      'inherit_option', m.inherit_option,
      'set_option', m.set_option
    ) order by parent.rolname, child.rolname), '[]'::jsonb)
    from pg_auth_members m
    join pg_roles parent on parent.oid = m.roleid
    join pg_roles child on child.oid = m.member
  ),
  'default_acl', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'owner', pg_get_userbyid(d.defaclrole),
      'schema', n.nspname,
      'object_type', d.defaclobjtype,
      'acl', case when d.defaclacl is null then null else (
        select coalesce(jsonb_agg(jsonb_build_object(
          'grantee', case when x.grantee = 0 then 'PUBLIC' else grantee.rolname end,
          'grantor', grantor.rolname,
          'privilege', x.privilege_type,
          'grantable', x.is_grantable
        ) order by case when x.grantee = 0 then 'PUBLIC' else grantee.rolname end, grantor.rolname, x.privilege_type, x.is_grantable), '[]'::jsonb)
        from aclexplode(d.defaclacl) x
        left join pg_roles grantee on grantee.oid = x.grantee
        join pg_roles grantor on grantor.oid = x.grantor
      ) end
    ) order by pg_get_userbyid(d.defaclrole), n.nspname, d.defaclobjtype), '[]'::jsonb)
    from pg_default_acl d
    left join pg_namespace n on n.oid = d.defaclnamespace
  ),
  'extensions', (
    select coalesce(jsonb_agg(jsonb_build_object('name', e.extname, 'version', e.extversion, 'schema', n.nspname) order by e.extname), '[]'::jsonb)
    from pg_extension e join pg_namespace n on n.oid = e.extnamespace
  )
  )
) as schema_catalog_inventory;
