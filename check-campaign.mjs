import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const {sideCampaign} = await import(pathToFileURL(resolve(process.argv[2] || '../mojulo','control/lib/graph/gameworld/side-map/campaign.js')));
const plan = JSON.parse(readFileSync('recipe/campaign.json'));
const ids = plan.worlds.map(w=>w.id);
const intro = plan.opening.id;
assert.equal(ids.length,8);
assert.deepEqual(sideCampaign(plan,[intro]).select,[intro]);
assert.deepEqual(sideCampaign(plan,[intro],[intro]).select,[]);
const built = [intro,...ids];
assert.deepEqual(sideCampaign(plan,built,[intro]).select,ids);
for(const id of ids) {
  const seven = built.filter(v=>v!==id);
  assert.equal(sideCampaign(plan,built,seven).fortress,false);
  const clear = sideCampaign(plan,built,[...seven,id,id]);
  assert.equal(clear.fortress,true);
  assert.equal(clear.rewards.length,8);
}
console.log('Eight selectable first worlds, eight possible last clears, no duplicate rewards.');
