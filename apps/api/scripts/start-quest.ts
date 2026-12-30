const LOCAL_TOOLS = 'http://localhost:8787/cdn-cgi/local';
const DATABASE = '88c06f36-e0d2-4031-91db-3120289f7a71';

type QueryAnswer = { result: { results: { rows: unknown[][] } }[] };

async function post(path: string, body?: object): Promise<Response> {
	const response = await fetch(`${LOCAL_TOOLS}${path}`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		...(body && { body: JSON.stringify(body) })
	}).catch(() => {
		throw new Error('Start `pnpm dev` first.');
	});
	if (!response.ok) throw new Error(await response.text());
	return response;
}

async function query(sql: string): Promise<unknown[][]> {
	const response = await post(`/explorer/api/d1/database/${DATABASE}/raw`, { sql });
	const { result } = (await response.json()) as QueryAnswer;
	return result[0]?.results.rows ?? [];
}

await query(`
	insert or replace into quest_slots (household_id, day, starts_at, ends_by)
	select id, date('now'), 0, (unixepoch() + 3 * 3600) * 1000 from households where quest_pace <> 'off'
`);
await post('/scheduled');
const started = await query(`
	select households.name, quests.title from quests
	join households on households.id = quests.household_id
	where quests.status = 'active' and quests.ends_at > unixepoch() * 1000
`);

for (const [household, quest] of started) console.log(`${household}: ${quest}`);
if (started.length === 0) console.log('No quest: a household needs at least two tasks due today.');
