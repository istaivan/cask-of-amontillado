// test_cask_kernel.mjs — native gcc C kernel == JS twin at 1e-9
import { execFileSync } from 'child_process';
import { writeFileSync, unlinkSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import * as twin from './cask_kernel_ref.mjs';

const dir = dirname(fileURLToPath(import.meta.url));
const cSrc = join(dir, 'cask_kernel.c');
const tag = `${process.pid}_${Date.now()}`;
const harness = join(dir, `_cask_harness_${tag}.c`);
const exe = join(dir, process.platform === 'win32' ? `_cask_harness_${tag}.exe` : `_cask_harness_${tag}`);

const linesC = [
  '#include <stdio.h>',
  'double cask_recall_wine_cost(double);',
  'double cask_mecha_repair_rate(void);',
  'double cask_orbit_altitude_min(void);',
  'double cask_mecha_strength(int);',
  'double cask_victory_wine_mid(void);',
  'double cask_garrison_growth(double, double);',
  'double cask_position_bonus(int, int, double);',
  'double cask_rps_multiplier(int, int);',
  'double cask_miscalc_chance(int);',
  'double cask_marmaduke_effectiveness(void);',
  'int main(void) {',
  '  double alts[] = {0, 50, 150, 200, 249.9, 250};',
  '  for (int i=0;i<6;i++) printf("cost %g = %.10f\\n", alts[i], cask_recall_wine_cost(alts[i]));',
  '  printf("repair = %.10f\\n", cask_mecha_repair_rate());',
  '  printf("orbit_min = %.10f\\n", cask_orbit_altitude_min());',
  '  for (int r=1;r<=11;r++) printf("str %d = %.10f\\n", r, cask_mecha_strength(r));',
  '  printf("wine_mid = %.10f\\n", cask_victory_wine_mid());',
  '  double times[] = {0, 10, 45, 120, 600};',
  '  for (int i=0;i<5;i++) printf("gar %g = %.10f\\n", times[i], cask_garrison_growth(times[i], 0.015));',
  '  printf("pos 0 1 0.0 = %.10f\\n", cask_position_bonus(0, 1, 0.0));',
  '  printf("pos 2 2 0.8 = %.10f\\n", cask_position_bonus(2, 2, 0.8));',
  '  printf("pos 5 3 -1.3 = %.10f\\n", cask_position_bonus(5, 3, -1.3));',
  '  for (int a=0;a<3;a++) for (int d=0;d<3;d++) printf("rps %d %d = %.10f\\n", a, d, cask_rps_multiplier(a, d));',
  '  for (int r=1;r<=5;r++) printf("miscalc %d = %.10f\\n", r, cask_miscalc_chance(r));',
  '  printf("marmaduke = %.10f\\n", cask_marmaduke_effectiveness());',
  '  return 0;',
  '}',
];
writeFileSync(harness, linesC.join('\n'));
execFileSync('gcc', [cSrc, harness, '-o', exe, '-lm', '-std=c99'], { stdio: 'inherit' });
const out = execFileSync(exe, { encoding: 'utf8' });
const lines = out.trim().split(/\r?\n/);
let fails = 0, n = 0;
function check(label, cVal, jVal) {
  n++;
  const d = Math.abs(cVal - jVal);
  if (d > 1e-9) { console.error('FAIL', label, cVal, jVal, d); fails++; }
  else console.log('ok', label, cVal);
}
for (const line of lines) {
  let m;
  if ((m = /^cost ([\d.eE+-]+) = ([\d.eE+-]+)/.exec(line))) {
    check('cost@' + m[1], +m[2], twin.cask_recall_wine_cost(+m[1]));
  } else if ((m = /^repair = ([\d.eE+-]+)/.exec(line))) {
    check('repair', +m[1], twin.cask_mecha_repair_rate());
  } else if ((m = /^orbit_min = ([\d.eE+-]+)/.exec(line))) {
    check('orbit_min', +m[1], twin.cask_orbit_altitude_min());
  } else if ((m = /^str (\d+) = ([\d.eE+-]+)/.exec(line))) {
    check('str@' + m[1], +m[2], twin.cask_mecha_strength(+m[1]));
  } else if ((m = /^wine_mid = ([\d.eE+-]+)/.exec(line))) {
    check('wine_mid', +m[1], twin.cask_victory_wine_mid());
  } else if ((m = /^gar ([\d.eE+-]+) = ([\d.eE+-]+)/.exec(line))) {
    check('gar@' + m[1], +m[2], twin.cask_garrison_growth(+m[1], 0.015));
  } else if ((m = /^pos (\d+) (\d+) ([\d.eE+-]+) = ([\d.eE+-]+)/.exec(line))) {
    check(`pos@${m[1]},${m[2]},${m[3]}`, +m[4], twin.cask_position_bonus(+m[1], +m[2], +m[3]));
  } else if ((m = /^rps (\d+) (\d+) = ([\d.eE+-]+)/.exec(line))) {
    check(`rps@${m[1]}v${m[2]}`, +m[3], twin.cask_rps_multiplier(+m[1], +m[2]));
  } else if ((m = /^miscalc (\d+) = ([\d.eE+-]+)/.exec(line))) {
    check('miscalc@' + m[1], +m[2], twin.cask_miscalc_chance(+m[1]));
  } else if ((m = /^marmaduke = ([\d.eE+-]+)/.exec(line))) {
    check('marmaduke', +m[1], twin.cask_marmaduke_effectiveness());
  }
}
try { unlinkSync(harness); unlinkSync(exe); } catch {}
if (fails) { console.error('PARITY FAIL', fails); process.exit(1); }
console.log('PARITY OK — ' + n + ' lines, C kernel === JS twin (1e-9)');
process.exit(0);
