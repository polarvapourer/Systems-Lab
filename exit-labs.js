// Each family describes an original exercise. Row IDs stay stable when inputs change.
import {paperFamilies} from './exit-paper.js?v=7c41e0a2d9';
const bit = n => Number(Boolean(n));
const hex = n => n.toString(16).toUpperCase().padStart(2,'0');
const bin = n => n.toString(2).padStart(8,'0');
const row = (skill, answer, why, choices) => ({skill, expected:String(answer), why, choices});
const levels = ['Low','High'];
const level = n => levels[bit(n)];
export const families = {
  interrupts(n) {
    const devices=['keyboard','network adapter','storage controller','timer'];
    const device=devices[n%4],interval=2+(n>>2)%12;
    return [6,6,'Choose how the processor learns of an event','A driver reads a '+device+' status register once every '+interval+' ms. Compare this with the device signalling the CPU when it needs service.',[
      row('Method used by the original driver','Polling','The driver repeatedly reads the status register to discover an event.',['Interrupt','Polling']),
      row('Longest wait before the next read, in ms (ignore processing time)',interval,'An event arriving just after one read waits almost an entire polling interval.'),
      row('What the CPU needs to preserve before returning from a handler','Interrupted execution state','The handler must preserve the state needed to resume the interrupted computation.',['All disk contents','Interrupted execution state','Every cache line on disk'])]];
  },
  scientific(n) {
    const frac=1+n%7,e=1+(n>>3)%4,sign=(n&32)?-1:1,f=1+frac/8;
    return [5,7,'Decode a binary scientific value','A normalised binary number is '+(sign<0?'−':'')+'1.'+frac.toString(2).padStart(3,'0')+'₂ × 2^'+e+'. Give decimal answers.',[
      row('Magnitude of the significand',f,'The three fractional bits represent '+frac+' eighths. Add the leading 1.'),
      row('Value including sign',sign*f*2**e,'Multiply '+f+' by '+2**e+' and apply the sign.')]];
  },
  opcodes(n) {
    const r=1+n%7,off=4*(1+(n>>4)%9);
    const lines=['addiu $t1, $s'+r+', '+off,'beq $s'+r+', $zero, finish','sw $t1, '+off+'($s'+r+')'];
    const shift=n%3, labels=['A','B','C'];
    return [8,8,'Match instruction to effect','Read these instructions independently. Each begins with the original register values.',[
      row('Instruction that writes a word to memory',labels[(2-shift+3)%3],'sw stores the source register at the address computed from base plus byte offset.',labels),
      row('Instruction that compares two registers for equality',labels[(1-shift+3)%3],'beq compares its two register operands and takes the branch on equality.',labels),
      row('Byte offset used by the store',off,'The constant before the parentheses in sw is a byte offset.')],
      labels.map((label,i)=>label+'   '+lines[(i+shift)%3])];
  },
  elapsed(n) {
    const start=100+n%520,delay=5+(n>>6)%80,port=40000+n%1000;
    return [11,8,'Measure response time in a packet list','Times below are milliseconds from the start of this original capture. The same TCP conversation contains one HTTP request and response.',[
      row('Client source port',port,'Read the source port on the outgoing request.'),
      row('Elapsed time between request and first HTTP response, in ms',delay,'Subtract the request time from the response time: '+(start+delay)+' − '+start+'.'),
      row('Does the intervening TCP ACK establish that HTTP succeeded?','No','It acknowledges transport bytes. The HTTP status line gives the application result.',['Yes','No'])],
      [start+' ms | '+port+' → 80 | HTTP GET /status',(start+2)+' ms | 80 → '+port+' | TCP ACK',(start+delay)+' ms | 80 → '+port+' | HTTP/1.1 503 Service Unavailable']];
  },
  switches(n) {
    const a=n%2,b=(n>>1)%2,series=Boolean(n&4),p=Boolean(n&8);
    const onA=p?!a:a,onB=!b,connected=series?onA&&onB:onA||onB;
    return [3,5,'Trace two controlled switches',
      'An ideal '+(p?'pMOS':'nMOS')+' switch controlled by A and a pMOS switch controlled by B connect X to Y in '+(series?'series':'parallel')+'. A is '+level(a)+' and B is '+level(b)+'.',[
        row('Switch A',onA?'On':'Off',(p?'pMOS conducts at Low.':'nMOS conducts at High.')+' A is '+level(a)+'.',['On','Off']),
        row('Switch B',onB?'On':'Off','B is '+level(b)+'. A pMOS conducts when its gate is Low.',['On','Off']),
        row('Path from X to Y',connected?'Connected':'Open',series?'Both switches must conduct along a series path.':'Either conducting branch completes a parallel path.',['Open','Connected'])]];
  },
  gate(n) {
    const nand=Boolean(n&1);
    return [3,6,'Complete a CMOS truth table','A CMOS gate has two nMOS switches in '+(nand?'series':'parallel')+' from output to ground. Its complementary pMOS network pulls the output high whenever the path to ground is open.',[
      ...[0,1,2,3].map(i=>{const a=i>>1,b=i%2,down=nand?a&&b:a||b;return row('A = '+a+', B = '+b,level(!down),down?'The conducting path to ground pulls the output low.':'The path to ground is open and the pull-up drives the output high.',levels)}),
      row('Gate function',nand?'NAND':'NOR',nand?'Only two high inputs pull the output low.':'Either high input pulls the output low.',['NAND','NOR','AND','OR'])]];
  },
  adderStage(n) {
    const a=n%16,b=(n>>4)%16,c=(n>>8)%2,sum=a+b+c;
    return [3,7,'Trace a four-bit adder','Add '+a.toString(2).padStart(4,'0')+' and '+b.toString(2).padStart(4,'0')+' with carry-in '+c+'.',[
      row('Unsigned total in decimal',sum,a+' + '+b+' + '+c+' = '+sum+'.'),
      row('Stored sum in four bits',(sum%16).toString(2).padStart(4,'0'),'Keep the low four bits of the total.'),
      row('Carry-out',sum>>4,'A total of 16 or above carries 1 into the next column.',['0','1'])]];
  },
  octets(n) {
    const x=16+n%216;
    return [2,2,'Convert an address octet','A trace shows the IPv4 address 192.0.2.'+x+'. Convert its final octet.',[
      row('Eight-bit binary',bin(x),'Write '+x+' as a sum of powers of two and retain all eight positions: '+bin(x)+'.'),
      row('Two hexadecimal digits (omit 0x)',hex(x),'Split '+bin(x)+' into two nibbles. Their values are '+(x>>4)+' and '+(x%16)+'.'),
      row('Bits in the whole IPv4 address',32,'There are four octets of eight bits each.')]];
  },
  bytes(n) {
    const first=65+n%26,second=97+(n>>5)%26,three=Boolean(n&1);
    const middle=three?'E2 82 AC':'C3 A9';
    return [5,5,'Read the boundaries in a UTF-8 file','The entire file in hexadecimal is '+hex(first)+' '+middle+' '+hex(second)+'. It has no byte order mark.',[
      row('Number of code points',3,'Each ASCII byte is one code point. The middle leading byte and its continuation bytes encode one more.'),
      row('Bytes in the middle code point',three?3:2,three?'E2 begins with 1110 and is followed by two continuation bytes.':'C3 begins with 110 and is followed by one continuation byte.'),
      row('Final byte as decimal',second,'The final byte is '+hex(second)+' hex, or '+(second>>4)+' × 16 + '+(second%16)+'.')]];
  },
  endian(n) {
    const hi=32+n%64,lo=144+(n>>6)%64,little=Boolean(n&1);
    return [2,8,'Read a memory dump','Two consecutive bytes at addresses 80 and 81 contain '+hex(hi)+' and '+hex(lo)+' respectively. Interpret them as one unsigned 16-bit '+(little?'little':'big')+'-endian word.',[
      row('Most significant byte (two hex digits)',hex(little?lo:hi),little?'The higher address contains the most significant byte.':'The lower address contains the most significant byte.'),
      row('Word value (four hex digits)',little?hex(lo)+hex(hi):hex(hi)+hex(lo),'Write the most significant byte first when writing the numerical value in hex.')]];
  },
  registers(n) {
    const a=2+n%15,b=2+(n>>4)%12,k=1+(n>>8)%9;
    return [8,3,'Trace register updates','Initially $s0 = '+a+' and $s1 = '+b+'. Execute the instructions in order.',[
      row('$t0 after instruction 1',a+b,'The first add reads both original registers.'),
      row('$s0 after instruction 2',b+k,'addi uses $s1 as its source: '+b+' + '+k+'.'),
      row('$t1 after instruction 3',a-k,'Subtract the updated $s0 from $t0: '+(a+b)+' − '+(b+k)+'.')],['add $t0, $s0, $s1','addi $s0, $s1, '+k,'sub $t1, $t0, $s0']];
  },
  branchPair(n) {
    const a=(n%21)-10,b=((n>>5)%21)-10,neq=Boolean(n&1),lt=Number(a<b);
    return [8,6,'Trace a signed comparison and branch','Initially $s0 = '+a+' and $s1 = '+b+'. Predict the outcome with branch delay slots disabled.',[
      row('$t2 after slt',lt,'slt writes 1 when its first source is strictly less than its second.',['0','1']),
      row('Where execution continues',(neq?lt:!lt)?'At hit':'At fallthrough',(neq?'bne takes the branch when the two compared values differ.':'beq takes the branch when the two compared values are equal.'),['At hit','At fallthrough'])],['slt $t2, $s0, $s1',(neq?'bne':'beq')+' $t2, $zero, hit','fallthrough: ...']];
  },
  arrayLoad(n) {
    const base=1024+4*(n%128),i=1+(n>>7)%3,vals=[3,7,11,15].map(x=>x+n%9);
    return [9,3,'Load one word from an array','A word array begins at byte address '+base+'. Its decimal values are '+vals.join(', ')+'. Register $s0 holds the base. Load the word at index '+i+' (indexing starts at zero).',[
      row('Offset in bytes',4*i,'Each word occupies four bytes. Multiply the index by four.'),
      row('Effective byte address',base+4*i,'Add the byte offset to '+base+'.'),
      row('Value loaded',vals[i],'At index '+i+' the array contains '+vals[i]+'. The load reads that value.')]];
  },
  http(n) {
    const k=10+n%150,port=49000+n%2000,missing=Boolean(n&1),path='/guide/'+(1+(n>>3)%90);
    return [11,8,'Read an HTTP conversation','Use this original practice trace. Frame numbers belong to this example.',[
      row('Frame containing the HTTP request',k+2,'The GET line identifies the request. The earlier TCP ACK has no HTTP request.'),
      row('Client port receiving the response',port,'The response travels from server port 80 back to the client’s original port.'),
      row('Application outcome',missing?'Resource not found':'Success','The HTTP status line in frame '+(k+4)+' gives the outcome.',['Resource not found','Success','Connection refused'])],
      ['Frame '+k+' | client → server | TCP '+port+' → 80 | ACK','Frame '+(k+2)+' | client → server | HTTP GET '+path,
       'Frame '+(k+3)+' | server → client | TCP 80 → '+port+' | ACK','Frame '+(k+4)+' | server → client | HTTP/1.1 '+(missing?'404 Not Found':'200 OK')]];
  },
  dns(n) {
    const k=10+n%140,ip='192.0.2.'+(1+(n>>3)%200),host='lab'+(1+n%20)+'.example';
    return [11,5,'Follow a DNS lookup','In this original practice trace, a client asks its resolver for an IPv4 address before opening a connection.',[
      row('Display filter for DNS messages','dns','The dns protocol filter shows the decoded DNS messages.',['tcp','http.request','dns']),
      row('Frame containing the DNS answer',k+1,'The response carries an A record for the requested name.'),
      row('Destination IP of the new connection',ip,'The client uses the address supplied in the A record.')],
      ['Frame '+k+' | DNS query | A '+host,'Frame '+(k+1)+' | DNS response | '+host+' A '+ip,'Frame '+(k+3)+' | TCP SYN | client → web server']];
  },
  layers(n) {
    const encrypted=Boolean(n&1),k=18+n%160;
    return [11,7,'Inspect the encapsulation','An original packet summary for frame '+k+' shows Ethernet II / IPv4 / TCP / '+(encrypted?'TLS application data':'HTTP request')+'. There is no tunnel.',[
      row('Header immediately inside Ethernet','IPv4','The Ethernet payload starts with the network-layer IPv4 header.',['TCP','Ethernet II','IPv4']),
      row('Layer containing the destination port','TCP','Ports identify transport endpoints and appear in the TCP header.',['IPv4','TCP','Ethernet II']),
      row('Can you directly read the request path without decryption keys?',encrypted?'No':'Yes',encrypted?'The application bytes are encrypted inside TLS.':'The request line is plaintext HTTP in this frame.',['Yes','No'])]];
  },
  filters(n) {
    const k=30+n%100,port=40000+n%10000;
    return [10,12,'Select a Wireshark display filter','These four rows come from an original teaching trace.',[
      row('Filter for HTTP requests only','http.request','http.request selects the decoded request and excludes the HTTP response.',['http','http.request','dns','tcp.port == 80']),
      row('Number of rows matching tcp.port == 80',3,'The TCP ACK and both HTTP packets use TCP port 80. The DNS query uses UDP.'),
      row('Frame shown by http.response',k+4,'The HTTP status line identifies the response.')],
      ['Frame '+k+' | UDP | DNS query','Frame '+(k+1)+' | TCP '+port+' → 80 | ACK','Frame '+(k+3)+' | TCP '+port+' → 80 | HTTP GET /index','Frame '+(k+4)+' | TCP 80 → '+port+' | HTTP 200 OK']];
  }
};
Object.assign(families, paperFamilies);
export function labQuestion(family, seed, indices, trace) {
  const spec = families[family](seed, trace);
  const {week,section,title,stem,fields,data=[],mono=false,ticks=false} = Array.isArray(spec) ?
    {week:spec[0],section:spec[1],title:spec[2],stem:spec[3],fields:spec[4],data:spec[5]} : spec;
  if (ticks) return {week,section,title,stem,data,mono,format:'ticks',family,seed,
    statements:fields.map((f,index)=>({...f,index,section,skill:title}))};
  const parts = fields.map((f,index)=>({...f,index,section})).filter(f=>!indices || indices.includes(f.index));
  return {week,section,title,stem,data,mono,format:'parts',family,seed,parts};
}
