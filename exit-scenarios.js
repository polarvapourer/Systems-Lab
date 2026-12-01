// Rows in the two scenarios test the same skills, so a retry can target a single mistake.
export const scenarios = {
  1: {
    skills: [['Instruction fetch',4], ['Byte addressing',4], ['Input and output',2], ['Persistent storage',2]],
    forms: [
      ['A temperature logger fetches a four-byte instruction at byte address 240. It reads a sensor into RAM. It writes the day’s log to flash later.',
        ['The program counter can supply the fetch address.',true,'The processor uses the program counter to locate the next instruction. Here it fetches from address 240.'],
        ['The next sequential instruction starts at 241.',false,'The instruction occupies bytes 240 through 243. The next one starts at 244.'],
        ['Reading the sensor is an output operation from the processor’s point of view.',false,'The reading enters the processor from a peripheral, so this is input.'],
        ['A reading copied to flash can survive loss of power.',true,'Flash retains stored bits without continuous power. A reading still held only in ordinary RAM would be lost.']],
      ['A controller fetches a two-byte instruction at byte address 98. It reads a switch, turns on a lamp and holds the switch reading in ordinary DRAM.',
        ['The value of the switch determines the address used to fetch this instruction.',false,'The fetch address comes from the program counter before the switch is read.'],
        ['If execution continues in sequence, the next fetch starts at 100.',true,'The two instruction bytes occupy addresses 98 and 99.'],
        ['Turning on the lamp is an output operation.',true,'The controller sends a signal to a peripheral to change its state.'],
        ['The switch reading in DRAM survives a power cut.',false,'DRAM needs power and refresh to retain its contents.']]]
  },
  2: {
    skills: [['Fixed-width result',7], ['Unsigned carry',7], ['Signed overflow',7], ['Two’s complement',5]],
    forms: [
      ['An eight-bit adder receives 01111111 and 00000001. Interpret signed values using two’s complement.',
        ['The stored result is 10000000.',true,'127 + 1 gives the bit pattern 10000000. The destination stores all eight bits.'],
        ['There is a carry out of bit 7.',false,'The unsigned sum is 128, which fits in eight unsigned bits.'],
        ['Signed overflow occurs.',true,'The largest signed eight-bit integer is 127. Adding one exceeds that bound.'],
        ['The stored result represents +128 as a signed byte.',false,'In two’s complement the high bit has weight −128. The remaining bits here are zero.']],
      ['An eight-bit adder receives 11111110 and 00000011. Interpret signed values using two’s complement.',
        ['The stored result is 00000010.',false,'254 + 3 = 257. The low eight bits encode 1.'],
        ['The unsigned addition produces a carry-out.',true,'257 = 256 + 1. The ninth bit is the carry-out.'],
        ['The signed addition exceeds the eight-bit signed range.',false,'The signed calculation is −2 + 3 = 1, which fits.'],
        ['The first operand represents −2.',true,'As an unsigned pattern it is 254. Subtract 256 to decode this negative signed byte.']]]
  },
  3: {
    skills: [['XOR',6], ['Sum bit',7], ['Carry-out',7], ['Carry propagation',7]],
    forms: [
      ['One full-adder column receives A = 1, B = 1 and carry-in = 1.',
        ['A XOR B is 1.',false,'XOR of equal bits is 0. The carry-in is a separate input.'],
        ['The sum bit is 1.',true,'1 + 1 + 1 = 3, or 11 in binary. Its low bit is 1.'],
        ['The carry-out is 0.',false,'The total 3 contains one group of two, so the carry-out is 1.'],
        ['The next more significant column receives a carry-in of 1.',true,'This column passes its carry-out to its neighbour on the left.']],
      ['One full-adder column receives A = 0, B = 1 and carry-in = 1.',
        ['A XOR B is 1.',true,'The two data bits differ, so their XOR is 1.'],
        ['This column stores 1 as its sum bit.',false,'0 + 1 + 1 = 2, or 10 in binary. Its low bit is 0.'],
        ['The carry-out is 1.',true,'The total is two. The high bit of binary 10 is the carry.'],
        ['The carry goes to the next less significant column.',false,'A carry from bit i contributes to bit i + 1, whose weight is twice as large.']]]
  },
  4: {
    skills: [['Cache block boundaries',6], ['Spatial locality',6], ['Cache hits',6], ['DRAM refresh',2]],
    forms: [
      ['An empty cache fetches aligned 16-byte blocks from DRAM on a miss. A processor reads byte addresses 30, 31 and 32 in order. No block is evicted.',
        ['Addresses 30 and 32 belong to the same block.',false,'30 is in the block covering 16–31. Address 32 starts the next block.'],
        ['Fetching the block for 30 also brings in byte 31.',true,'A block fill transfers the neighbouring bytes through address 31.'],
        ['The read at 32 is a cache hit.',false,'Neither previous read fetched the block starting at 32.'],
        ['The DRAM cells need periodic refresh.',true,'Charge leaks from DRAM cells even while the machine is powered.']],
      ['An empty cache fetches aligned eight-byte blocks from DRAM. The processor reads byte addresses 7, 8 and 9 in order. No block is evicted.',
        ['The first two reads use different blocks.',true,'7 is the final byte of block 0–7 and 8 starts block 8–15.'],
        ['Fetching byte 7 brings byte 8 into the cache on the same fill.',false,'The fill ends at the aligned block boundary after byte 7.'],
        ['The read at 9 hits the block loaded for 8.',true,'Both addresses lie in block 8–15 and that block is still present.'],
        ['DRAM retains a charged bit indefinitely while power is on.',false,'A DRAM capacitor gradually loses charge. Refresh restores the stored value.']]]
  },
  5: {
    skills: [['Code points',4], ['UTF-8 length',5], ['ASCII in UTF-8',4], ['Continuation bytes',5]],
    forms: [
      ['A file contains exactly A (U+0041) followed by é (U+00E9), encoded in UTF-8 without a byte order mark or terminator.',
        ['The file represents three code points.',false,'The text has two specified code points. One of them occupies two bytes.'],
        ['The file occupies three bytes.',true,'A uses one UTF-8 byte. U+00E9 uses two.'],
        ['The byte for A is 0x41.',true,'UTF-8 preserves the one-byte encoding for ASCII characters.'],
        ['The second byte of é begins with the bits 11.',false,'Each UTF-8 continuation byte begins with 10.']],
      ['A UTF-8 file contains exactly € (U+20AC) and B (U+0042), without a byte order mark or terminator.',
        ['The file represents two code points.',true,'U+20AC and U+0042 are the two specified values.'],
        ['The two characters occupy two bytes in total.',false,'The euro sign uses three UTF-8 bytes and B uses one.'],
        ['B needs a leading byte followed by a continuation byte.',false,'U+0042 is ASCII and fits in one UTF-8 byte, 0x42.'],
        ['Two bytes of the euro sign have the prefix 10.',true,'A three-byte sequence has one leading byte followed by two continuation bytes.']]]
  },
  6: {
    skills: [['Page number',2], ['Page offset',2], ['Physical address',2], ['Page faults',3]],
    forms: [
      ['Pages contain 256 bytes. Virtual byte address 785 belongs to a present page mapped to physical frame 6. Number pages and frames from zero.',
        ['The virtual page number is 3.',true,'785 = 3 × 256 + 17. The quotient identifies page 3.'],
        ['Address translation changes the offset from 17 to 6.',false,'The mapping replaces the page number with a frame number. The offset remains 17.'],
        ['The physical byte address is 1553.',true,'Frame 6 starts at 6 × 256 = 1536. Add the offset 17 to get 1553.'],
        ['Using different page and frame numbers causes a page fault.',false,'A present mapping can point to any permitted frame. Different numbers are normal.']],
      ['Pages contain 128 bytes. Virtual byte address 299 belongs to a present page mapped to frame 5. Assume the read is permitted.',
        ['The virtual page number is 5.',false,'299 = 2 × 128 + 43. Five is the physical frame number.'],
        ['The physical byte has offset 43 within its frame.',true,'Translation preserves the remainder when the virtual address is divided by 128.'],
        ['The physical address is 48.',false,'The frame number counts frames. The byte address is 5 × 128 + 43 = 683.'],
        ['A non-resident page would require the operating system to handle a page fault.',true,'If this valid page were absent from memory, the access would fault before it could complete.']]]
  }
};
Object.assign(scenarios, {
  8: {
    skills: [['Immediate operands',3], ['Branch condition',6], ['Loop iterations',6], ['Branch displacement',9]],
    forms: [
      ['Initially $t0 = 1 and $t1 = 4. The loop runs addiu $t0,$t0,1 then bne $t0,$t1,loop. The instructions are adjacent and branch delay slots are disabled.',
        ['The 1 in addiu is a literal value.',true,'The immediate field supplies the value added to the source register.'],
        ['The branch is taken when $t0 equals 4.',false,'bne branches when its two register values differ.'],
        ['The addition executes three times.',true,'The successive results are 2, 3 and 4. The branch falls through after the third addition.'],
        ['The encoded branch displacement is −1 word.',false,'The displacement is measured from the instruction after the branch. The loop starts two words before that address.']],
      ['Initially $t0 = 3. The loop runs addiu $t0,$t0,-1 then bne $t0,$zero,loop. The adjacent instructions start at byte addresses 100 and 104. Branch delay slots are disabled.',
        ['The −1 in addiu names a register.',false,'It is a signed immediate. Adding it subtracts one from the old value.'],
        ['The first branch is taken.',true,'After one subtraction the counter is 2, which differs from zero.'],
        ['The branch is taken three times.',false,'The branch executes at counter values 2, 1 and 0. Only the first two branches are taken.'],
        ['A branch displacement of −2 words reaches address 100.',true,'The branch base is 104 + 4 = 108. Adding −2 × 4 bytes gives 100.']]]
  },
  9: {
    skills: [['Stack allocation',5], ['Word store address',5], ['Nested calls',6], ['Returning to the caller',6]],
    forms: [
      ['A MIPS function starts with $sp = 4096. It subtracts 16 from $sp, executes sw $ra,12($sp) and then uses jal to call a helper.',
        ['After allocation, $sp is 4080.',true,'The stack grows towards smaller addresses. Subtracting 16 from 4096 leaves 4080.'],
        ['The saved word starts at 4108.',false,'The store uses the updated stack pointer. Its address is 4080 + 12 = 4092.'],
        ['jal leaves the incoming return link untouched in $ra.',false,'jal writes a new link into $ra so the helper can return to this function.'],
        ['Reloading the saved word can recover the incoming return address.',true,'The store preserved the original link in the frame before jal replaced it.']],
      ['A MIPS function starts with $sp = 8200. It allocates 24 bytes, stores $ra at 16($sp), and calls a helper with jal.',
        ['The new stack pointer is 8224.',false,'Allocation subtracts 24, giving 8176.'],
        ['The saved return address starts at byte address 8192.',true,'Add the byte offset to the new stack pointer, 8176 + 16 = 8192.'],
        ['The helper receives a return link in $ra.',true,'jal records a link back to the calling function.'],
        ['Restoring $sp alone restores the incoming link in $ra.',false,'Changing $sp changes an address register. The saved link must also be reloaded into $ra before the outer return.']]]
  },
  10: {
    skills: [['Bits per symbol',4], ['Bit rate',4], ['Frame overhead',6], ['Link acknowledgements',7]],
    forms: [
      ['A toy wireless link uses four distinct symbol states at 3000 symbols/s. Each 100-bit frame includes 20 overhead bits. The sender expects a link ACK for a unicast frame.',
        ['One symbol can represent two bits.',true,'Two bits select one of four states because 2² = 4.'],
        ['The raw bit rate is 3000 bit/s.',false,'At two bits per symbol the raw rate is 3000 × 2 = 6000 bit/s.'],
        ['Two full frames contain 160 payload bits.',true,'Each frame carries 100 − 20 = 80 payload bits. Two frames carry 160.'],
        ['A missing ACK proves that the data frame never reached the receiver.',false,'The data may have arrived and the ACK may have been lost on the return path.']],
      ['A toy wireless link uses eight distinct symbol states at 2000 symbols/s. Each 64-bit frame includes 16 overhead bits. A unicast sender receives a link ACK.',
        ['One symbol represents eight bits.',false,'Three bits select among eight states because 2³ = 8.'],
        ['The raw bit rate is 6000 bit/s.',true,'Multiply 2000 symbols/s by three bits per symbol.'],
        ['One full frame carries 64 payload bits.',false,'The total includes overhead. Only 64 − 16 = 48 bits carry payload.'],
        ['The link ACK gives the sender evidence of reception on this hop.',true,'The receiving station acknowledges the local frame. A remote application can still fail later.']]]
  },
  11: {
    skills: [['Packet endpoints',1], ['Transport headers',2], ['HTTP request path',8], ['HTTP response status',8]],
    forms: [
      ['A trace records an HTTPS exchange using TLS over TCP. You can inspect the packets at the client but have no TLS keys. There is no proxy or VPN. Decide what you can read directly from the trace.',
        ['The outgoing packet shows the destination IP address.',true,'IP forwarding uses the destination field in the visible IP header.'],
        ['The TCP port numbers are visible.',true,'TLS protects the application data carried by TCP. The TCP header contains the ports.'],
        ['The exact path requested by the browser is visible in the TCP header.',false,'The path is part of the HTTP request carried inside TLS. TCP has no path field.'],
        ['A TCP acknowledgement tells you whether the server sent HTTP status 200.',false,'The ACK concerns TCP bytes. The HTTP status is inside the encrypted application data.']],
      ['Compare two ordinary HTTP/1.1 exchanges captured at a laptop. Both use TCP. One uses plaintext HTTP and the other uses TLS. You have no decryption keys, proxy or VPN.',
        ['Adding TLS hides the source IP field of the laptop’s outgoing packet.',false,'The outer IP header still identifies the source and destination of the packet.'],
        ['You can recognise TCP in both exchanges.',true,'TCP headers sit outside the TLS records, so the transport protocol is visible in both captures.'],
        ['In the plaintext exchange you can read the request path from a captured GET line.',true,'The GET line contains the request target. Plaintext HTTP leaves those bytes readable.'],
        ['In the TLS exchange the HTTP status is exposed as a TCP flag.',false,'HTTP status belongs to the application response. TCP flags describe transport events such as acknowledgements.']]]
  }
});
