import fs from 'node:fs'
import assert from 'node:assert/strict'

// Derive only public application tables. No connection to Supabase.
export async function verifyTypes(db) {
  const path = 'src/types/database.ts'
  const columns = (
    await db.query(`select table_name,column_name,udt_name,is_nullable,column_default
 from information_schema.columns where table_schema='public' order by table_name,ordinal_position`)
  ).rows
  const keys = (
    await db.query(`select conname,conrelid::regclass::text as child,confrelid::regclass::text as parent,
 array(select attname::text from unnest(conkey) with ordinality as keys(k,pos) join pg_attribute on attrelid=conrelid and attnum=k order by pos) as fields
 from pg_constraint where contype='f' and connamespace='public'::regnamespace
 and confrelid<>'auth.users'::regclass order by conname`)
  ).rows
  let output = `// Generated from isolated SQL by .local-checks/phase735.mjs --write-types
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

type Table<R, Required extends keyof R, F> = {
  Row: R
  Insert: Pick<R, Required> & Partial<Omit<R, Required>>
  Update: Partial<Omit<R, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'revision'>>
  Relationships: F
}

export interface Database {
  public: {
    Tables: {
`
  for (const t of new Set(columns.map((c) => c.table_name))) {
    const fields = columns.filter((c) => c.table_name === t)
    const required = fields.filter(
      (c) => c.is_nullable === 'NO' && c.column_default === null,
    )
    output += '      ' + t + ': Table<{\n'
    for (const c of fields) {
      const type = {
        text: 'string',
        uuid: 'string',
        timestamptz: 'string',
        date: 'string',
        time: 'string',
        int4: 'number',
        int8: 'number',
        numeric: 'number',
        bool: 'boolean',
        _text: 'string[]',
        _int2: 'number[]',
        jsonb: 'Json',
      }[c.udt_name]
      assert.ok(type, c.udt_name)
      output +=
        '        ' +
        c.column_name +
        ': ' +
        type +
        (c.is_nullable === 'YES' && type !== 'Json' ? ' | null' : '') +
        '\n'
    }
    output +=
      '      }, ' +
      required.map((c) => "'" + c.column_name + "'").join(' | ') +
      ', ['
    for (const k of keys.filter((k) => k.child === t)) {
      output +=
        "\n        { foreignKeyName: '" +
        k.conname +
        "'; columns: " +
        JSON.stringify(k.fields) +
        "; isOneToOne: false; referencedRelation: '" +
        k.parent +
        "'; referencedColumns: ['id','user_id'] },"
    }
    output += ']>\n'
  }
  output += `    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
export type ProfileRow = Database['public']['Tables']['profiles']['Row']
export type ProfileInsert = Database['public']['Tables']['profiles']['Insert']
export type ProfileUpdate = Database['public']['Tables']['profiles']['Update']
`
  if (process.argv.includes('--write-types')) fs.writeFileSync(path, output)
  else
    assert.equal(
      fs.readFileSync(path, 'utf8').replaceAll('\r\n', '\n'),
      output,
      'Datenbanktypen weichen ab',
    )
}
