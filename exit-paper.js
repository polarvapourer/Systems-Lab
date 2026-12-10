// Generators for the 17-question exit paper. Each follows the style of one practice-test
// question and draws extra variants from the weekly labs. Every value comes from a seeded
// generator, so a new seed gives a new question rather than a copied one.

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const pick = (r, a) => a[Math.floor(r() * a.length)];
const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
function mix(r, items) {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const row = (skill, answer, why, choices, loose = false) => ({skill, expected:String(answer), why, choices, loose});
const pad = (n, w) => n.toString(2).padStart(w, '0');
const ordinal = ['first','second','third','fourth','fifth','sixth','seventh','eighth'];

/* ---------- Computer architecture ---------- */

// A network is a transistor {type, gate} or {op:'series'|'parallel', kids:[...]}.
const connected = (net, input) => net.type ? (net.type === 'nmos' ? input[net.gate] === 1 : input[net.gate] === 0)
  : net.op === 'series' ? net.kids.every(k => connected(k, input)) : net.kids.some(k => connected(k, input));
const transistors = ['nmos','pmos'].flatMap(type => ['A','B'].map(gate => ({type, gate})));
const join = (op, kids) => ({op, kids});
const canon = n => n.type ? n.type + n.gate : n.op + '(' + n.kids.map(canon).sort().join(',') + ')';
const nets = transistors.flatMap(a => transistors.map(b => ({a, b})));
const pairs = ['series','parallel'].flatMap(op => nets.map(({a, b}) => join(op, [a, b])));
const triples = transistors.flatMap(a => pairs.flatMap(p => [join(p.op, [a, ...p.kids]), join(p.op === 'series' ? 'parallel' : 'series', [a, p])]));
const networks = [...new Map([...transistors, ...pairs, ...triples].map(n => [canon(n), n])).values()];
const describe = net => (net.kids[0].type === net.kids[1].type ? 'two ' + net.kids[0].type : 'nmos and pmos') + ' in ' + net.op;
const kinds = ['nmos and pmos in series','two nmos in series','nmos and pmos in parallel','two nmos in parallel','two pmos in parallel','two pmos in series'];
function netLines(net, from, to, name) {
  const list = [], label = n => {
    if (n.type) { list.push(name + (list.length + 1) + ' is ' + n.type + ' with its gate on ' + n.gate); return name + list.length; }
    return '(' + n.kids.map(label).join(n.op === 'series' ? ' then ' : ' alongside ') + ')';
  };
  const shape = label(net);
  return [...list, net.type ? shape + ' alone joins ' + from + ' to ' + to : 'Arrangement from ' + from + ' to ' + to + ': ' + shape.slice(1, -1) +
    ' · “then” means in series and “alongside” means in parallel'];
}
const inputs = [{A:1,B:1},{A:1,B:0},{A:0,B:1},{A:0,B:0}];
const hl = v => v ? 'High' : 'Low';
function outcome(gate, input) {
  const up = connected(gate.up, input), down = connected(gate.down, input);
  return up && down ? 'short' : !up && !down ? 'undefined' : up ? 'High' : 'Low';
}
const connectives = {'A and B':'1000','A or B':'1110','not (A and B)':'0111','not (A or B)':'0001','A xor B':'0110','A implies B':'1011','B implies A':'1101'};
const gates = networks.flatMap(up => networks.map(down => ({up, down})));
const goodGates = gates.filter(g => {
  const table = inputs.map(i => outcome(g, i) === 'High' ? 1 : outcome(g, i) === 'Low' ? 0 : 'x').join('');
  return Object.values(connectives).includes(table);
});
const badGates = gates.filter(g => {
  const results = inputs.map(i => outcome(g, i));
  return results.filter(x => x === 'short').length === 1 && results.filter(x => x === 'undefined').length === 1;
});
const gateData = g => ['Pull-up network (between High and the output):', ...netLines(g.up, 'High', 'the output', 'U'),
  'Pull-down network (between the output and Low):', ...netLines(g.down, 'the output', 'Low', 'D')];

const statementBanks = {
  interrupts: {week:6, section:6, title:'Interrupts', stem:'Select the TRUE statements about interrupts from the following list.', rows:[
    ['On an interrupt the processor registers must be preserved so the interrupted program can carry on later.', true, 'The registers hold the running program’s state.'],
    ['After a handler finishes, the operating system may resume a different process from the one that was interrupted.', true, 'The scheduler can choose any ready process.'],
    ['A timer interrupt lets the operating system take back control from a program that never gives up the processor.', true, 'Without an interrupt nothing forces the running program to stop.'],
    ['Preserving state on an interrupt does not involve copying the cache contents to disk.', true, 'Only the execution state, chiefly the registers, needs saving.'],
    ['A USB host controller polls its devices instead of waiting for them to raise interrupts.', true, 'USB exchanges are always started by the host controller.'],
    ['Polling is only a textbook alternative. No real hardware uses it.', false, 'USB is a widely used polling design.'],
    ['Every process supplies its own interrupt handler, chosen by the hardware when that process is interrupted.', false, 'Handlers belong to the operating system and are chosen by the interrupt source.'],
    ['Saving the program counter alone is enough to resume an interrupted process.', false, 'The other registers must be preserved too.'],
    ['A purely software mechanism can halt a program that is running on the CPU.', false, 'Something physical has to interrupt the processor while that program runs.'],
    ['The program counter is part of the state preserved when an interrupt is taken.', true, 'It records where the interrupted program should continue.'],
    ['Interrupts let a device signal the CPU without the CPU repeatedly checking the device.', true, 'That avoids the wasted reads of polling.'],
    ['Interrupts are only needed on computers with more than one core.', false, 'Single-core machines rely on them too, for example for timers and input.'],
    ['While a handler runs, the interrupted program’s registers can be discarded.', false, 'They are needed to resume that program.']]},
  memory: {week:4, section:2, title:'Memory technologies', stem:'Select the TRUE statements about memory technologies from the following list.', rows:[
    ['SRAM keeps its value for as long as it is powered, without refresh.', true, 'Two cross-coupled inverters hold each other in a stable state.'],
    ['A DRAM cell stores its bit as charge on a capacitor, so it must be refreshed.', true, 'The charge leaks away and has to be rewritten periodically.'],
    ['Flash memory keeps its contents when the power is removed.', true, 'Flash is non-volatile.'],
    ['An SRAM cell can be built from the same field-effect transistors used in logic gates.', true, 'It is made from inverters plus two access transistors.'],
    ['At 2 GHz, an average DRAM access of about 60 ns costs over a hundred clock cycles.', true, '60 ns × 2 cycles per ns = 120 cycles.'],
    ['DRAM is non-volatile, which is why it is used for long-term storage.', false, 'DRAM loses its contents without power.'],
    ['Main memory uses SRAM because SRAM cells are denser than DRAM cells.', false, 'DRAM is denser and cheaper. SRAM is used for caches.'],
    ['A running program can freely rewrite the contents of ROM.', false, 'ROM contents are fixed at manufacture.'],
    ['A hard disk has a shorter access time than flash memory.', false, 'Disk access takes milliseconds. Flash takes microseconds.'],
    ['A DRAM cell uses one transistor and one capacitor per bit.', true, 'This small cell is why DRAM is dense.'],
    ['Writing a flash cell relies on electrons tunnelling through an insulating layer.', true, 'Charge is trapped on an isolated floating gate.'],
    ['SRAM has to be refreshed thousands of times a second.', false, 'Refresh is a DRAM requirement.'],
    ['PROM can be rewritten many times with ordinary store instructions.', false, 'PROM is programmed once by special circuitry.']]},
  virtual: {week:6, section:3, title:'Virtual memory and caches', stem:'Select the TRUE statements about virtual memory and caching from the following list.', rows:[
    ['When virtual memory is viewed as a cache, main memory plays the part of the cache.', true, 'Main memory holds the pages currently in use from the larger virtual memory.'],
    ['A page fault corresponds to a cache miss.', true, 'The page needed is not in main memory.'],
    ['The page offset is copied unchanged from the virtual address to the physical address.', true, 'Only the page number is translated.'],
    ['Whole blocks are fetched into a cache because nearby addresses are likely to be used soon.', true, 'This is spatial locality.'],
    ['A page fault means the program contains a bug and must be terminated.', false, 'The OS normally loads the page and resumes the program.'],
    ['Each virtual page must be placed in the physical frame with the same number.', false, 'The page table can map a page to any frame.'],
    ['Larger pages need fewer bits for the page offset.', false, 'More bytes per page need more offset bits.'],
    ['A cache hit requires the data to be fetched from main memory.', false, 'On a hit, the data is already in the cache.'],
    ['A page table maps virtual page numbers to physical frame numbers.', true, 'This is the translation step.'],
    ['Caches work well partly because programs reuse recently used data.', true, 'This is temporal locality.'],
    ['With virtual memory, programs no longer need main memory at all.', false, 'Pages must be in main memory to be used.'],
    ['After a page fault, the faulting instruction completes before the page is loaded.', false, 'The instruction is retried once the page is in memory.']]},
  buses: {week:6, section:6, title:'Buses and links', stem:'Select the TRUE statements about buses and communication links from the following list.', rows:[
    ['A bus carries more than one bit at a time.', true, 'A bus has several data lines working in parallel.'],
    ['Every device on a shared bus sees each message and must recognise those addressed to it.', true, 'The medium is shared, so each device filters by address.'],
    ['Mbps measures megabits per second, not megabytes per second.', true, 'The lowercase b stands for bits.'],
    ['The minimum transfer time is latency plus message size divided by bandwidth.', true, 'This ignores protocol overheads.'],
    ['A 1 MB file sent over a 1 Mbps link takes about one second plus the latency.', false, '1 MB is 8 Mb, so the transfer takes about 8 seconds plus the latency.'],
    ['Bus speeds are usually quoted in megabytes per second instead of as a frequency.', false, 'Bus speeds are usually given as a frequency such as GHz.'],
    ['The front-side bus carries every communication inside the CPU.', false, 'The CPU contains many internal buses of its own.'],
    ['Doubling a link’s bandwidth halves its latency.', false, 'Latency and bandwidth are independent.'],
    ['USB sends one bit at a time over a twisted pair, so its communication is packet-based.', true, 'Serial links group bits into packets.'],
    ['Latency is the delay before the first bit of a message arrives.', true, 'Bandwidth then decides how fast the rest follows.'],
    ['Devices on a bus can never be polled.', false, 'USB is a bus that works entirely by polling.'],
    ['A 10 Mbps link transfers 10 megabytes every second.', false, '10 Mbps is 10 megabits, or 1.25 megabytes, per second.']]},
  cpu: {week:1, section:4, title:'Processors and cores', stem:'Select the TRUE statements about processors from the following list.', rows:[
    ['A CPU is defined by its role in the machine, while a microprocessor is defined by how it is built.', true, 'One is a functional description and the other is an implementational one.'],
    ['Each core of a multicore chip can execute instructions at the same time as the others.', true, 'Cores are independent processors on one chip.'],
    ['Phone chips combine efficiency cores with performance cores to extend battery life.', true, 'Light tasks run on the low-power cores.'],
    ['A 2 GHz clock completes one cycle every 0.5 ns.', true, '1 / (2 × 10^9) s = 0.5 × 10^-9 s.'],
    ['A 64-bit processor must have 64 general-purpose registers.', false, '64-bit describes the word width, not the register count.'],
    ['Code compiled for x86 runs unchanged on an ARM processor.', false, 'The two instruction sets are different.'],
    ['In a von Neumann machine, programs and data are kept in separate memories.', false, 'Instructions and data share one memory.'],
    ['An ALU in a 64-bit architecture produces 32-bit results.', false, 'The ALU output matches the 64-bit word.'],
    ['Most phone processors use the ARM architecture.', true, 'ARM dominates low-power devices.'],
    ['Each core contains its own control unit and arithmetic logic unit.', true, 'That is what lets a core work as a processor on its own.'],
    ['Every microprocessor is used as the CPU of a general-purpose computer.', false, 'Billions are embedded in cars, appliances and toys.'],
    ['Clock speed alone decides how fast every program runs.', false, 'Memory access, cores and instruction mix also matter.']]}
};

/* ---------- Digital representation ---------- */

const wide = [[0xE9,'é'],[0xF1,'ñ'],[0x3B1,'α'],[0x62C,'ج'],[0x939,'ह'],[0x516B,'八'],[0x20AC,'€'],[0x1F600,'a 4-byte emoji']];
function utf8(cp) {
  if (cp < 0x80) return [cp];
  if (cp < 0x800) return [0xC0 | cp >> 6, 0x80 | cp & 63];
  if (cp < 0x10000) return [0xE0 | cp >> 12, 0x80 | cp >> 6 & 63, 0x80 | cp & 63];
  return [0xF0 | cp >> 18, 0x80 | cp >> 12 & 63, 0x80 | cp >> 6 & 63, 0x80 | cp & 63];
}
const hex2 = n => n.toString(16).padStart(2, '0');
// Decimal significand and exponent from an exact decimal string (value >= 1).
function decimalScientific(text) {
  const [whole, frac = ''] = text.split('.');
  const digits = (whole + frac).replace(/^0+/, '');
  const rest = digits.slice(1).replace(/0+$/, '');
  return [digits[0] + (rest ? '.' + rest : ''), String(whole.length - 1)];
}

/* ---------- Networks ---------- */

const siteNames = ['www.harbourlibrary.example','www.tidebooks.example','www.northfieldrail.example','www.copperkettle.example','www.lanternmuseum.example','www.quayside-press.example','www.meadowclinic.example','www.orbitcycles.example'];
const extraHosts = ['static.cdnhub.example','ads.bannerworks.example','fonts.typeshelf.example','img.photobay.example','track.metricly.example'];
const paths = ['/download.html','/timetable.html','/index.html','/catalogue/search.html','/events.html','/opening-hours.html','/news/today.html'];
export function packetTrace(seed) {
  const r = rng(seed ^ 0x5A17);
  const client = '192.168.' + int(r, 0, 9) + '.' + int(r, 2, 250);
  const resolver = client.split('.').slice(0, 3).join('.') + '.1';
  const server = '198.51.100.' + int(r, 2, 250);
  const extraIp = '203.0.113.' + int(r, 2, 250);
  const host = pick(r, siteNames), extra = pick(r, extraHosts), path = pick(r, paths);
  const port = int(r, 49152, 60999), dnsPort = int(r, 30000, 48000), segs = int(r, 3, 6);
  let f = int(r, 1, 30);
  const frames = [], rows = [];
  const add = (key, src, dst, proto, info) => { frames[key] = f; rows.push('Frame ' + f + ' | ' + src + ' → ' + dst + ' | ' + proto + ' | ' + info); f++; };
  add('syn', client, server, 'TCP', port + ' → 80 [SYN]');
  add('synack', server, client, 'TCP', '80 → ' + port + ' [SYN, ACK]');
  add('ack', client, server, 'TCP', port + ' → 80 [ACK]');
  add('get', client, server, 'HTTP', 'GET ' + path + ' HTTP/1.1 · Host: ' + host);
  add('getack', server, client, 'TCP', '80 → ' + port + ' [ACK]');
  for (let i = 0; i < segs; i++) {
    if (i === 1) {
      add('query', client, resolver, 'DNS', 'Standard query A ' + extra + ' · UDP ' + dnsPort + ' → 53');
      add('answer', resolver, client, 'DNS', 'Standard query response A ' + extra + ' A ' + extraIp + ' · UDP 53 → ' + dnsPort);
    }
    add('seg' + i, server, client, 'TCP', '80 → ' + port + ' [ACK] Len=1380 · TCP segment of a reassembled PDU');
  }
  add('response', server, client, 'HTTP', 'HTTP/1.1 200 OK (text/html)');
  add('final', client, server, 'TCP', port + ' → 80 [ACK]');
  const tls = r() < 0.5;
  if (tls) {
    const secure = '203.0.113.' + int(r, 2, 250), tlsPort = port + int(r, 1, 9);
    add('tlssyn', client, secure, 'TCP', tlsPort + ' → 443 [SYN]');
    add('tlssynack', secure, client, 'TCP', '443 → ' + tlsPort + ' [SYN, ACK]');
    add('hello', client, secure, 'TLSv1.3', 'Client Hello');
  }
  return {client, resolver, server, extraIp, host, extra, path, port, dnsPort, frames, rows, segs, tls};
}
const traceIntro = 'Use the capture summary below. It is an original example for practice and does not come from a QM+ file.';

/* ---------- Families ---------- */

export const paperFamilies = {
  pairTable(seed) {
    const r = rng(seed), input = pick(r, inputs);
    const chosen = mix(r, pairs).filter((n, i, all) => all.findIndex(m => describe(m) === describe(n)) === i).slice(0, 4);
    const t = (x, i) => 'T' + i + ' is ' + x.type + ' with its gate on ' + x.gate;
    const data = chosen.flatMap(({op, kids:[a, b]}, i) => ['Circuit ' + (i + 1) + ':', ...(op === 'series'
      ? [t(a, 1) + ', joining X to node M', t(b, 2) + ', joining node M to Y']
      : [t(a, 1) + ', joining X to Y', t(b, 2) + ', also joining X to Y'])]);
    const fields = chosen.flatMap((n, i) => [
      row('Circuit ' + (i + 1) + ' · description', describe(n), 'Two transistors sharing node M are in series. Two both joining X to Y are in parallel.', kinds),
      row('Circuit ' + (i + 1) + ' · X to Y', connected(n, input) ? 'connection' : 'no connection',
        'nmos conducts when its gate is High and pmos when it is Low. A series path needs both to conduct, a parallel path needs either.', ['connection','no connection'])]);
    return {week:3, section:5, title:'Transistor pairs', mono:true, fields, data,
      stem:'Each small circuit below contains two transistors. Describe each circuit and say whether it connects X and Y when A is ' + hl(input.A) + ' (' + input.A + ') and B is ' + hl(input.B) + ' (' + input.B + ').'};
  },
  badGate(seed) {
    const r = rng(seed), g = pick(r, badGates), results = inputs.map(i => outcome(g, i));
    const s = inputs[results.indexOf('short')], u = inputs[results.indexOf('undefined')];
    const io = ['High (1)','Low (0)'], v = x => x ? 'High (1)' : 'Low (0)';
    if (r() < 0.5) return {week:3, section:6, title:'A flawed gate design', mono:true, data:gateData(g),
      stem:'The gate below is a bad design. Use the transistor networks to find when it fails.', fields:[
        row('When the output is connected to both High and Low, the result is a', 'short', 'High and Low are joined directly through the output.', ['short','undefined']),
        row('When the output is connected to neither High nor Low, the result is', 'undefined', 'Nothing drives the output.', ['short','undefined']),
        row('Inputs giving a short · A is', v(s.A), 'Check each input pair: both networks conduct only for this one.', io),
        row('Inputs giving a short · B is', v(s.B), 'Check each input pair: both networks conduct only for this one.', io),
        row('Inputs giving an undefined output · A is', v(u.A), 'Neither network conducts only for this input pair.', io),
        row('Inputs giving an undefined output · B is', v(u.B), 'Neither network conducts only for this input pair.', io)]};
    return {week:3, section:6, title:'Analyse a gate design', mono:true, data:gateData(g),
      stem:'For each input pair, decide what the output is connected to. Choose short if it reaches both rails and undefined if it reaches neither.', fields:[
        ...inputs.map((i, k) => row('A = ' + hl(i.A) + ', B = ' + hl(i.B), results[k], 'Pull-up ' + (connected(g.up, i) ? 'conducts' : 'is open') + ', pull-down ' + (connected(g.down, i) ? 'conducts' : 'is open') + '.', ['High','Low','short','undefined'])),
        row('Is this a good gate design?', 'No', 'A good gate never produces a short or an undefined output.', ['Yes','No'])]};
  },
  gateTable(seed) {
    const r = rng(seed), g = pick(r, goodGates);
    const table = inputs.map(i => outcome(g, i));
    const name = Object.keys(connectives).find(k => connectives[k] === table.map(x => x === 'High' ? 1 : 0).join(''));
    return {week:3, section:6, title:'Identify a logic gate', mono:true, data:gateData(g),
      stem:'The design below is a logic gate. Give its output for each input pair and identify the connective it calculates. High (1) means true and Low (0) means false.',
      fields:[...inputs.map((i, k) => row('A = ' + hl(i.A) + ', B = ' + hl(i.B), table[k],
        (connected(g.up, i) ? 'The pull-up network conducts, so the output is High.' : 'The pull-down network conducts, so the output is Low.'), ['High','Low'])),
        row('Logical connective', name, 'Compare the output column with each truth table.', Object.keys(connectives))]};
  },
  archTicks(seed) {
    const r = rng(seed), bank = statementBanks[pick(r, Object.keys(statementBanks))];
    const trues = mix(r, bank.rows.filter(x => x[1])), falses = mix(r, bank.rows.filter(x => !x[1]));
    const t = int(r, 2, 4);
    const rows = mix(r, [...trues.slice(0, t), ...falses.slice(0, 6 - t)]);
    return {week:bank.week, section:bank.section, title:bank.title, stem:bank.stem, ticks:true,
      fields:rows.map(([text, yes, why]) => ({text, yes, why}))};
  },
  utf8Bytes(seed) {
    const r = rng(seed);
    for (;;) {
      const count = int(r, 5, 7);
      const chars = Array.from({length:count}, () => r() < 0.5 ? [97 + int(r, 0, 25)] : pick(r, wide));
      const enc = chars.map(c => utf8(c[0]));
      const bytes = enc.flat();
      const ascii = chars.map((c, i) => c[0] < 128 ? i : -1).filter(i => i >= 0);
      if (bytes.length > 15 || ascii.length < 3 || ascii.length === count) continue;
      const starts = enc.map((_, i) => enc.slice(0, i).flat().length);
      const k = int(r, 0, count - 1), m = int(r, 1, count - 1), j = int(r, 1, ascii.length - 1);
      const idx = bytes.map((_, i) => String(i));
      const letter = String.fromCharCode(chars[ascii[j]][0]);
      return {week:5, section:5, title:'Bytes in a UTF-8 file', mono:true,
        stem:'The bytes below are a short UTF-8 file of letters from different languages. Byte positions start at 0.',
        data:bytes.map((b, i) => 'Byte ' + String(i).padStart(2, ' ') + '  ' + pad(b, 8)),
        fields:[...bytes.map((b, i) => row('Byte ' + i, b < 128 ? 'ASCII' : 'not ASCII', 'ASCII bytes start with 0. Bytes starting 110, 1110, 11110 or 10 belong to longer characters.', ['ASCII','not ASCII'])),
          row('How many bytes does the ' + ordinal[k] + ' character have?', enc[k].length, 'Its leading byte ' + pad(enc[k][0], 8) + ' gives the length.', ['1','2','3','4']),
          row('Position of the first byte of the ' + ordinal[m] + ' character', starts[m], 'Add the lengths of the earlier characters.', idx),
          row('Position of the last byte of the ' + ordinal[m] + ' character', starts[m] + enc[m].length - 1, 'Start position plus length minus one.', idx),
          row('How many characters are there in total?', count, 'Count the leading bytes: those not starting with 10.', Array.from({length:10}, (_, i) => String(i + 1))),
          row('ASCII code of a is 97. What is the ' + ordinal[j] + ' ASCII character? (letter only)', letter, pad(letter.charCodeAt(0), 8) + ' is ' + letter.charCodeAt(0) + ', which is ' + (letter.charCodeAt(0) - 97) + ' letters after a.')]};
    }
  },
  addressBits(seed) {
    const r = rng(seed);
    if (r() < 0.6) {
      const octets = Array.from({length:4}, () => int(r, 16, 255));
      return {week:2, section:2, title:'Bits in an IPv4 address', mono:true,
        stem:'An IPv4 address is written as four decimal numbers from 0 to 255. A trace shows the address ' + octets.join('.') + '.',
        fields:[row('How many bits does each of the four numbers represent?', 8, 'Each number ranges from 0 to 255, which needs eight bits.', ['3','4','6','8','10','it depends on the number']),
          row('How many bits are in a whole IPv4 address?', 32, 'Four numbers of eight bits each.', ['4','12','16','24','32','64']),
          ...octets.map((o, i) => row('Number ' + (i + 1) + ' in eight-bit binary', pad(o, 8), o + ' = ' + pad(o, 8) + ' when written as a sum of powers of two.', undefined, true)),
          ...octets.map((o, i) => row('Number ' + (i + 1) + ' in hex (two digits, no 0x)', hex2(o), 'Split ' + pad(o, 8) + ' into two nibbles: ' + (o >> 4) + ' and ' + (o & 15) + '.', undefined, true))]};
    }
    const pairs = Array.from({length:6}, () => int(r, 0, 255)), k = int(r, 1, 5);
    const mac = pairs.map(p => hex2(p).toUpperCase()).join('-');
    return {week:10, section:4, title:'Bits in a MAC address', mono:true,
      stem:'A network card has the MAC address ' + mac + ', written in hex.',
      fields:[row('How many bits does one hex digit represent?', 4, 'Sixteen values need four bits.', ['2','4','8','16']),
        row('How many bits are in the whole MAC address?', 48, 'Six pairs of eight bits each.', ['32','48','64','128']),
        row('The ' + ordinal[k] + ' pair in binary (eight bits)', pad(pairs[k], 8), 'Convert each hex digit to four bits.', undefined, true),
        row('The ' + ordinal[k] + ' pair in decimal', pairs[k], 'The two digits are ' + (pairs[k] >> 4) + ' × 16 + ' + (pairs[k] & 15) + '.'),
        row('How many different MAC addresses are possible?', '2^48', 'Each of 48 bits can be 0 or 1.', ['2^32','2^48','6 × 2^8','16^12 × 2'])]};
  },
  wrongSum(seed) {
    const r = rng(seed);
    let a, b;
    do { a = int(r, 1, 255); b = int(r, 1, 255); } while (!((a | b) & 128) || a + b < 256);
    const carries = [0];
    for (let i = 0; i < 8; i++) carries.unshift((((a >> i) & 1) + ((b >> i) & 1) + carries[0]) >> 1);
    const carryText = carries.join(''), sum = a + b, low = sum & 255;
    const flip = (s, i) => s.slice(0, i) + (s[i] === '0' ? '1' : '0') + s.slice(i + 1);
    const wrongCarry = flip(flip(carryText, int(r, 1, 4)), int(r, 5, 7)), wrongSum = flip(sum.toString(2), int(r, 2, 7));
    const tc = n => n >= 128 ? n - 256 : n;
    return {week:2, section:7, title:'Correct an addition', mono:true,
      stem:'The working below adds two numbers in unsigned binary, but the carries and result are wrong.',
      data:['  ' + pad(a, 8), '  ' + pad(b, 8) + ' +', ' ' + wrongCarry + '   carries', ' ' + wrongSum + '   result'],
      fields:[row('Correct binary result (not fixed width)', sum.toString(2), a + ' + ' + b + ' = ' + sum + '.', undefined, true),
        row('Correct carries (nine bits, including the initial 0 on the right)', carryText, 'Work right to left. Each column passes its carry to the next.', undefined, true),
        row('Result in eight-bit two’s complement', pad(low, 8), 'Discard the carry out of the leftmost column.', undefined, true),
        row('First number in eight-bit two’s complement (decimal)', tc(a), a >= 128 ? 'The leading 1 means ' + a + ' − 256.' : 'The leading 0 means it is positive.'),
        row('Second number in eight-bit two’s complement (decimal)', tc(b), b >= 128 ? 'The leading 1 means ' + b + ' − 256.' : 'The leading 0 means it is positive.'),
        row('Value of the eight-bit result in decimal', tc(low), 'Read the eight result bits as two’s complement.' + (tc(a) + tc(b) !== tc(low) ? ' The true sum does not fit, so this is overflow.' : ''))]};
  },
  sciBinary(seed) {
    const r = rng(seed);
    if (r() < 0.6) {
      const frac = int(r, 0, 127) * 2 + 1, e = int(r, 2, 6);
      const bits = pad(frac, 8), mant = '1' + bits;
      const standard = mant.slice(0, e + 1) + '.' + mant.slice(e + 1).replace(/0+$/, '');
      const value = String(parseInt(mant, 2) / 2 ** (8 - e));
      const [sig, exp] = decimalScientific(value);
      return {week:5, section:7, title:'Binary scientific notation',
        stem:'A number in binary scientific notation has significand 1.' + bits + ' and exponent ' + e.toString(2) + ' (binary). Give exact answers without trailing zeros.',
        fields:[row('Standard binary form (such as 1011.01001)', standard, 'Exponent ' + e + ' moves the binary point ' + e + ' places right.', undefined, true),
          row('Decimal value (such as 138.54)', value, 'Add the place values of the 1 bits.', undefined, true),
          row('Decimal significand (mantissa)', sig, 'Leave exactly one non-zero digit before the point.', undefined, true),
          row('Decimal exponent', exp, 'Count how far the decimal point moved.', undefined, true)]};
    }
    const sign = int(r, 0, 1), e = int(r, 1, 6), frac = int(r, 1, 31);
    const fbits = pad(frac, 5).replace(/0+$/, '');
    const exp = pad(e + 1023, 11);
    const all = (String(sign) + exp + fbits).padEnd(64, '0');
    const value = (sign ? -1 : 1) * parseInt('1' + fbits, 2) / 2 ** fbits.length * 2 ** e;
    return {week:6, section:5, title:'Decode an IEEE 754 double', mono:true,
      stem:'The bits below are a number in IEEE 754 64-bit format (1 sign bit, 11 exponent bits with bias 1023, 52 fraction bits).',
      data:[all.match(/.{8}/g).join(' ')],
      fields:[row('Sign bit', sign, 'The first bit is the sign.', ['0','1']),
        row('Is the number positive or negative?', sign ? 'negative' : 'positive', 'A sign bit of 1 means negative.', ['positive','negative']),
        row('The 11 exponent bits', exp, 'Bits 2 to 12 of the pattern.', undefined, true),
        row('Value of the exponent in decimal', e, (e + 1023) + ' − 1023 = ' + e + '.'),
        row('Full significand in binary', '1.' + fbits, 'Put the implicit leading 1 before the fraction bits.', undefined, true),
        row('Decimal value', value, '1.' + fbits + '₂ × 2^' + e + (sign ? ', made negative.' : '.'), undefined, true)]};
  },
  matchEffect(seed) {
    const r = rng(seed), regs = mix(r, ['$s1','$s2','$s3','$t1','$t2','$t3']);
    const [x, y, z, w] = regs, k = int(r, 2, 9);
    const moves = [(d, s) => 'add ' + d + ', $0, ' + s, (d, s) => 'ori ' + d + ', ' + s + ', 0', (d, s) => 'or ' + d + ', $0, ' + s, (d, s) => 'addi ' + d + ', ' + s + ', 0'];
    const [m1, m2] = mix(r, moves);
    const pool = mix(r, [
      ['Copies the contents of ' + y + ' into ' + x, m1(x, y), 'add ' + y + ', $0, ' + x],
      ['Copies the contents of ' + x + ' into ' + y, m2(y, x), 'or ' + x + ', $0, ' + x],
      ['Adds ' + k + ' to the contents of ' + z, 'addi ' + z + ', ' + z + ', ' + k, 'add ' + z + ', ' + z + ', ' + k],
      ['Doubles the contents of ' + z, 'add ' + z + ', ' + z + ', ' + z, 'addi ' + z + ', ' + z + ', 2'],
      ['Sets ' + w + ' to zero', 'add ' + w + ', $0, $0', 'addi ' + w + ', ' + w + ', 0'],
      ['Negates the contents of ' + w, 'sub ' + w + ', $0, ' + w, 'sub ' + w + ', ' + w + ', $0']]).slice(0, 4);
    const choices = mix(r, [...new Set([...pool.map(p => p[1]), ...pool.slice(0, 2).map(p => p[2])])]);
    return {week:8, section:3, title:'Match instructions to effects', mono:true,
      stem:'Match each description with the MIPS instruction that carries it out. Some options do not match any description.',
      fields:pool.map(([d, ok]) => row(d, ok, ok + ' does this. $0 always holds zero, and only I-format instructions take a constant.', choices))};
  },
  sltBranch(seed) {
    const r = rng(seed), [x, y, t] = mix(r, ['$t0','$t1','$t2','$s0','$s1']), label = pick(r, ['JUMP','DONE','SKIP','TARGET']);
    const conds = {
      'greater than or equal to': ['slt ' + t + ', ' + x + ', ' + y, 'beq ' + t + ', $0, ' + label, x + ' < ' + y + ' is false exactly when ' + x + ' ≥ ' + y + '.'],
      'strictly greater than': ['slt ' + t + ', ' + y + ', ' + x, 'bne ' + t + ', $0, ' + label, y + ' < ' + x + ' is true exactly when ' + x + ' > ' + y + '.'],
      'strictly less than': ['slt ' + t + ', ' + x + ', ' + y, 'bne ' + t + ', $0, ' + label, 'slt sets 1 when ' + x + ' < ' + y + '. Branch when it is not zero.'],
      'less than or equal to': ['slt ' + t + ', ' + y + ', ' + x, 'beq ' + t + ', $0, ' + label, y + ' < ' + x + ' is false exactly when ' + x + ' ≤ ' + y + '.']};
    const sltChoices = ['slt ' + t + ', ' + x + ', ' + y, 'slt ' + t + ', ' + y + ', ' + x, 'slt ' + x + ', ' + y + ', ' + t, 'slt ' + y + ', ' + t + ', ' + x];
    const branchChoices = ['beq ' + t + ', $0, ' + label, 'bne ' + t + ', $0, ' + label, 'bne ' + y + ', ' + x + ', ' + label, 'beq ' + t + ', ' + y + ', ' + label];
    const picked = mix(r, Object.keys(conds)).slice(0, 2);
    return {week:8, section:6, title:'Branch with slt', mono:true,
      stem:'For each condition, choose two instructions that branch to ' + label + ' when the value in ' + x + ' meets it. Use ' + t + ' for the comparison result.',
      fields:picked.flatMap(c => [row('Branch if ' + x + ' is ' + c + ' ' + y + ' · first instruction', conds[c][0], conds[c][2], sltChoices),
        row('Branch if ' + x + ' is ' + c + ' ' + y + ' · second instruction', conds[c][1], conds[c][2], branchChoices)])};
  },
  matchSequence(seed) {
    const r = rng(seed), k = int(r, 2, 9);
    const templates = [
      [['add $t2, $t1, $t1','add $t0, $t2, $t2'], 't0 = 4*t1'],
      [['sub $t0, $t1, $t3','addi $t0, $t2, -' + k,'add $t0, $t1, $t0'], 't0 = t1 + t2 - ' + k],
      [['addi $t1, $t1, ' + k,'add $t1, $t1, $t2','add $t0, $t1, $t1'], 't0 = 2*(t1 + t2 + ' + k + ')'],
      [['add $t0, $t1, $t1','add $t0, $t0, $t1','sub $t0, $t0, $t2'], 't0 = 3*t1 - t2'],
      [['sub $t0, $t2, $t1','addi $t0, $t0, ' + k], 't0 = t2 - t1 + ' + k],
      [['add $t0, $t1, $t2','sub $t0, $0, $t0'], 't0 = -(t1 + t2)'],
      [['addi $t0, $t3, ' + k,'add $t0, $t0, $t0','add $t0, $t0, $t2'], 't0 = 2*(t3 + ' + k + ') + t2'],
      [['add $t2, $t2, $t2','add $t0, $t1, $t2'], 't0 = t1 + 2*t2']];
    const chosen = mix(r, templates).slice(0, 4), used = chosen.slice(0, 3), choices = mix(r, chosen.map(c => c[1]));
    return {week:8, section:3, title:'Match code to expressions', mono:true,
      stem:'Each sequence takes $t1, $t2 and $t3 as inputs and leaves a result in $t0. Take each one as written and match it with the expression it calculates. One expression is left over.',
      data:used.flatMap((c, i) => ['Sequence ' + (i + 1) + ':', ...c[0].map(l => '  ' + l)]),
      fields:used.map((c, i) => row('Sequence ' + (i + 1), c[1], 'Track each register after every instruction. Later writes replace earlier ones.', choices))};
  },
  arrayAccess(seed) {
    const r = rng(seed), [dir, size, load] = pick(r, [['.word',4,'lw'],['.half',2,'lh'],['.byte',1,'lb']]);
    const name = pick(r, ['SCORES','READINGS','TABLE','VALUES','COUNTS']), n = int(r, 4, 6), k = int(r, 2, n);
    const values = Array.from({length:n}, () => int(r, 1, 99));
    const offsets = [...new Set([size * (k - 1), size * k, k - 1, k, 4 * (k - 1)])].map(String);
    const fields = [
      row('First instruction', 'load the address of the array using la', 'la puts the label’s address in a register. lw would load a value instead.', ['load the address of the array using lw','load the address of the array using la','load the length of the array using la','load the length of the array using lw']),
      row('Instruction that loads the element', load, dir + ' elements are ' + size + ' byte' + (size > 1 ? 's' : '') + ' long, so use ' + load + '.', ['lw','lh','lb','la']),
      row('Offset from the start of the array, in bytes', size * (k - 1), 'The ' + ordinal[k - 1] + ' element has index ' + (k - 1) + ', and each element takes ' + size + ' byte' + (size > 1 ? 's' : '') + '.', offsets),
      row('This is because', 'the first element of the array has offset 0', 'Counting starts at offset 0, not 1.', ['I want the array element with index ' + k,'the first element of the array has offset 0'])];
    if (size > 1) fields.push(row('and', 'MIPS uses byte addressing', 'Offsets count bytes, so multiply the index by the element size.', ['the offset corresponds to the number of elements','MIPS uses byte addressing']));
    return {week:9, section:3, title:'Load an array element', mono:true,
      stem:'Using the data below, I want to load the ' + ordinal[k - 1] + ' element of ' + name + ' into a register using two instructions.',
      data:['.data', name + '_LEN: .word ' + n, name + ':', ...values.map(v => '    ' + dir + ' ' + v)], fields};
  },
  netLayers(seed, t = packetTrace(seed)) {
    const r = rng(seed), dns = r() < 0.5, frame = dns ? t.frames[pick(r, ['query','answer'])] : t.frames[pick(r, ['get','response'])];
    const protos = ['Transmission Control Protocol','QUIC','Domain Name System','User Datagram Protocol','Internet Protocol','Ethernet','Wireless','Hypertext Transfer Protocol'];
    return {week:11, section:7, title:'Protocols in a packet', mono:true, stem:traceIntro + ' Which protocol is used at each layer of frame ' + frame + '? The capture was taken on a wired network.', data:t.rows,
      fields:[row('Application layer', dns ? 'Domain Name System' : 'Hypertext Transfer Protocol', dns ? 'The frame is a DNS message.' : 'The frame carries an HTTP message.', protos),
        row('Transport layer', dns ? 'User Datagram Protocol' : 'Transmission Control Protocol', dns ? 'DNS queries use UDP to port 53.' : 'HTTP runs over TCP to port 80.', protos),
        row('Network layer', 'Internet Protocol', 'IP addresses identify the hosts.', protos),
        row('Data link layer', 'Ethernet', 'A wired capture is framed by Ethernet.', protos)]};
  },
  netFill(seed, t = packetTrace(seed)) {
    const r = rng(seed), f = t.frames;
    if (r() < 0.6) {
      const frameChoices = mix(r, [f.get, f.response, f.syn, f.query].map(String));
      const ips = mix(r, [t.client, t.server, t.resolver, t.extraIp]);
      return {week:11, section:8, title:'Follow an HTTP request', mono:true, stem:traceIntro, data:t.rows, fields:[
        row('The first HTTP request is in frame', f.get, 'Find the first GET line.', frameChoices),
        row('Its response is in frame', f.response, 'The status line HTTP/1.1 200 OK completes the response.', frameChoices),
        row('IP address of the client requesting the page', t.client, 'The source of the GET request.', ips),
        row('IP address of the server', t.server, 'The destination of the GET request.', ips),
        row('Resource requested', t.path, 'The path follows GET.', mix(r, [t.path, t.extra, 'http://' + t.host, pick(r, paths.filter(p => p !== t.path))])),
        row('Host it is requested from', t.host, 'The Host header names the server.', mix(r, [t.host, t.extra, ...mix(r, siteNames.filter(s => s !== t.host)).slice(0, 2)]))]};
    }
    return {week:11, section:2, title:'Trace a TCP connection', mono:true, stem:traceIntro, data:t.rows, fields:[
      row('Frame with the first packet of the three-way handshake', f.syn, 'The handshake begins with SYN.'),
      row('Frame with the second packet of the handshake', f.synack, 'The server answers with SYN, ACK.'),
      row('Frame with the third packet of the handshake', f.ack, 'The client completes it with ACK.'),
      row('Server port used for HTTP', 80, 'The client sends to well-known port 80.'),
      row('Client port for this connection', t.port, 'The source port of the client’s SYN.'),
      row('How many TCP segments carrying data are shown before the final HTTP response frame?', t.segs, 'Count the Len=1380 segments. The response frame completes the reassembled message.')]};
  },
  netFacts(seed, t = packetTrace(seed)) {
    const r = rng(seed), wrongIp = t.extraIp.replace(/\d+$/, n => String((Number(n) + int(r, 1, 40)) % 250 + 2));
    const facts = [
      ['The IP address of ' + t.extra + ' is ' + t.extraIp + '.', 'The IP address of ' + t.extra + ' is ' + wrongIp + '.', 'The DNS response in frame ' + t.frames.answer + ' gives the A record.'],
      ['The DNS query is sent to port 53 using UDP.', 'The DNS query is sent to port 53 using TCP.', 'Frame ' + t.frames.query + ' shows UDP ' + t.dnsPort + ' → 53.'],
      ['The HTTP response finishes in frame ' + t.frames.response + '.', 'The HTTP response finishes in frame ' + t.frames.getack + '.', 'Frame ' + t.frames.getack + ' is only a TCP ACK.'],
      ['The client asks the DNS server at ' + t.resolver + '.', 'The client asks the DNS server at ' + t.server + '.', 'The query’s destination is the resolver.'],
      ['The TCP acknowledgement in frame ' + t.frames.getack + ' does not show that the HTTP request succeeded.', 'The TCP acknowledgement in frame ' + t.frames.getack + ' shows that the HTTP request succeeded.', 'A TCP ACK confirms bytes arrived. Only the HTTP status line gives the result.']];
    return {week:11, section:5, title:'True or false from a capture', mono:true, stem:traceIntro + ' Decide whether each statement is true.', data:t.rows,
      fields:mix(r, facts).slice(0, 3).map(([yes, no, why]) => { const truth = r() < 0.5; return row(truth ? yes : no, truth ? 'True' : 'False', why, ['True','False']); })};
  },
  netProtocols(seed, t = packetTrace(seed)) {
    const r = rng(seed), mode = int(r, 0, 2);
    if (mode === 2) {
      const names = t.tls ? 'TCP, HTTP, DNS and TLSv1.3' : 'TCP, HTTP and DNS';
      return {week:11, section:7, title:'Protocols in a capture', mono:true, stem:traceIntro + ' Look only at the protocol field (the third field of each row).', data:t.rows,
        fields:[row('How many different protocol names appear in that column?', t.tls ? 'four' : 'three', 'The names are ' + names + '. Wireshark shows the highest protocol it decodes in each frame.', ['two','three','four','five']),
          row('Which of these appear?', names, 'UDP is present, but it is shown under DNS rather than named in the column.', ['TCP, HTTP and DNS','TCP, HTTP, DNS and TLSv1.3','TCP, UDP, HTTP and DNS','HTTP and DNS'])]};
    }
    const app = mode === 0;
    const sets = ['HTTP and DNS','TCP and UDP','TCP, UDP, HTTP and DNS','TCP, HTTP and DNS','HTTP only'];
    return {week:11, section:7, title:'Protocols in a capture', mono:true, stem:traceIntro + ' Complete the sentence about the protocols used.', data:t.rows,
      fields:[row('Number of protocols used at the ' + (app ? 'application' : 'transport') + ' layer', 'two', app ? 'HTTP and DNS are application protocols.' : 'TCP carries HTTP and UDP carries DNS.', ['one','two','three','four']),
        row('Those protocols are', app ? 'HTTP and DNS' : 'TCP and UDP', app ? 'TCP and UDP sit one layer below.' : 'HTTP and DNS sit one layer above.', sets)]};
  },
  netOrder(seed, t = packetTrace(seed)) {
    const r = rng(seed), dns = r() < 0.4;
    const order = ['Ethernet II header','IP header', dns ? 'UDP header' : 'TCP header', dns ? 'DNS query' : 'HTTP request'];
    return {week:11, section:7, title:'Order the headers', mono:true,
      stem:traceIntro + ' Put the parts of frame ' + (dns ? t.frames.query : t.frames.get) + ' in order, from the first byte sent (left) to the last (right).', data:t.rows,
      fields:order.map((h, i) => row('Position ' + (i + 1), h, 'Each layer wraps the one above: link, network, transport, application.', mix(r, order)))};
  }
};
export const networkFamilies = ['netLayers','netFill','netFacts','netProtocols','netOrder'];
export const paperSlots = [
  ['pairTable','badGate','gateTable','archTicks'],
  ['utf8Bytes','addressBits','wrongSum','sciBinary'],
  ['matchEffect','sltBranch','matchSequence','arrayAccess'],
  networkFamilies
];
