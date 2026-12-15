import { createClient } from "npm:@supabase/supabase-js@2.95.0";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const ADMIN_EMAIL = "ewyderek@gmail.com";
const TOURNAMENT_SLUG = "wilmer-chadi-2026-2027";
const SOURCE_APP = "tigres-analizador";
const corsHeaders = {
  "Access-Control-Allow-Origin": "https://lachapabeisbol-lab.github.io",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Vary": "Origin",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8" },
});
const isUuid = (v: unknown): v is string => typeof v === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
const isDate = (v: unknown): v is string => {
  if (typeof v !== "string") return false;
  const parts = v.split("-");
  if (parts.length !== 3 || parts[0].length !== 4 || parts[1].length !== 2 || parts[2].length !== 2) return false;
  const d = new Date(v + "T00:00:00.000Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
};
const cleanText = (v: unknown, max: number) => typeof v === "string" && v.trim().length > 0 && v.length <= max;
const validTeam = (team: any) => team && cleanText(team.name, 100) &&
  ["A", "B"].includes(team.group) && Array.isArray(team.roster) && team.roster.length <= 60 &&
  team.roster.every((p: any) => p && cleanText(p.name, 120) &&
    (p.number == null || (typeof p.number === "string" && p.number.length <= 10)) &&
    (p.position == null || (typeof p.position === "string" && p.position.length <= 40)));
const validCalendarItem = (item: any) => {
  if (!item || !cleanText(item.id, 120) || !isDate(item.date) ||
      !["A", "B", "Especial"].includes(item.group) ||
      !["match", "event", "rest"].includes(item.type) ||
      !["pending", "finalized", "event", "rest"].includes(item.status)) return false;
  if (item.type === "match") return cleanText(item.homeTeam, 100) &&
    cleanText(item.awayTeam, 100) && item.homeTeam !== item.awayTeam &&
    (item.time == null || (typeof item.time === "string" && item.time.length <= 40)) &&
    (item.homeScore == null || (Number.isInteger(item.homeScore) && item.homeScore >= 0)) &&
    (item.awayScore == null || (Number.isInteger(item.awayScore) && item.awayScore >= 0));
  if (item.type === "event") return cleanText(item.event, 120);
  return cleanText(item.restingTeam, 100);
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405);
  if (!SUPABASE_URL || !SERVICE_KEY || !ANON_KEY) return json({ error: "Receptor no configurado" }, 500);
  const authHeader = req.headers.get("Authorization") ?? "";
  const token = authHeader.toLowerCase().startsWith("bearer ") ? authHeader.slice(7).trim() : "";
  if (!token) return json({ error: "Autenticación requerida" }, 401);
  const authClient = createClient(SUPABASE_URL, ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: authData, error: authError } = await authClient.auth.getUser(token);
  const user = authData?.user;
  if (authError || !user?.email || user.email.toLowerCase() !== ADMIN_EMAIL || !user.email_confirmed_at) {
    return json({ error: "Cuenta no autorizada para publicar" }, 403);
  }
  const admin = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: profile, error: profileError } = await admin.from("profiles")
    .select("role,account_status").eq("user_id", user.id).maybeSingle();
  if (profileError || !profile || profile.role !== "admin" || profile.account_status !== "active") {
    return json({ error: "La cuenta administradora no está activa" }, 403);
  }
  const raw = await req.text();
  if (raw.length > 1500000) return json({ error: "Paquete demasiado grande" }, 413);
  let body: any;
  try { body = JSON.parse(raw); } catch { return json({ error: "JSON inválido" }, 400); }
  const valid = body?.schemaVersion === 1 && body?.source === SOURCE_APP &&
    body?.tournamentSlug === TOURNAMENT_SLUG && isUuid(body?.publicationId) &&
    typeof body?.sourceUpdatedAt === "string" && !Number.isNaN(Date.parse(body.sourceUpdatedAt)) &&
    Array.isArray(body?.teams) && body.teams.length >= 1 && body.teams.length <= 30 &&
    body.teams.every(validTeam) && Array.isArray(body?.calendar) &&
    body.calendar.length >= 1 && body.calendar.length <= 200 &&
    body.calendar.every(validCalendarItem);
  if (!valid) return json({ error: "El catálogo no cumple el contrato de publicación v1" }, 400);

  const { data: tournament, error: tournamentError } = await admin.from("tournaments")
    .select("id").eq("slug", TOURNAMENT_SLUG).maybeSingle();
  if (tournamentError || !tournament) return json({ error: "Torneo no reconocido" }, 404);
  const { data: previous, error: previousError } = await admin.from("analizador_catalog_publications")
    .select("publication_id,source_updated_at").eq("tournament_id", tournament.id).maybeSingle();
  if (previousError) return json({ error: "No se pudo comprobar la publicación anterior" }, 500);
  if (previous?.publication_id === body.publicationId) return json({ ok: true, duplicate: true });
  if (previous?.source_updated_at && Date.parse(body.sourceUpdatedAt) < Date.parse(previous.source_updated_at)) {
    return json({ error: "Se rechazó una actualización más antigua que la ya publicada" }, 409);
  }

  const safePayload = {
    schemaVersion: 1,
    source: SOURCE_APP,
    tournamentSlug: TOURNAMENT_SLUG,
    sourceUpdatedAt: new Date(body.sourceUpdatedAt).toISOString(),
    teams: body.teams.map((team: any) => ({
      name: team.name.trim(), group: team.group,
      roster: team.roster.map((p: any) => ({
        name: p.name.trim(),
        ...(typeof p.number === "string" && p.number.trim() ? { number: p.number.trim() } : {}),
        ...(typeof p.position === "string" && p.position.trim() ? { position: p.position.trim() } : {}),
      })),
    })),
    calendar: body.calendar.map((item: any) => ({
      id: item.id, date: item.date, group: item.group, type: item.type, status: item.status,
      ...(item.homeTeam ? { homeTeam: item.homeTeam } : {}),
      ...(item.awayTeam ? { awayTeam: item.awayTeam } : {}),
      ...(item.time ? { time: item.time } : {}),
      ...(Number.isInteger(item.homeScore) ? { homeScore: item.homeScore } : {}),
      ...(Number.isInteger(item.awayScore) ? { awayScore: item.awayScore } : {}),
      ...(item.event ? { event: item.event } : {}),
      ...(item.restingTeam ? { restingTeam: item.restingTeam } : {}),
    })),
  };
  const now = new Date().toISOString();
  const { error: saveError } = await admin.from("analizador_catalog_publications").upsert({
    tournament_id: tournament.id,
    publication_id: body.publicationId,
    source_app: SOURCE_APP,
    schema_version: 1,
    source_updated_at: new Date(body.sourceUpdatedAt).toISOString(),
    published_at: now,
    status: "published",
    payload: safePayload,
    updated_at: now,
  }, { onConflict: "tournament_id" });
  if (saveError) {
    console.error("No se pudo guardar el catálogo", saveError.message);
    return json({ error: "No se pudo guardar el catálogo publicado" }, 500);
  }
  return json({ ok: true, accepted: true, publicationId: body.publicationId,
    teams: safePayload.teams.length, players: safePayload.teams.reduce((n: number, t: any) => n + t.roster.length, 0),
    calendarItems: safePayload.calendar.length, publishedAt: now });
});