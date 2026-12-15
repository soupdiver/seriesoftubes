/* ---------- Overbooking burstable deals (the Burst challenge option) ----------
   At each POP: the burst room sold (port minus commit of every burstable customer there, added up) over the room the
   POP has left tonight to send traffic out. The sales desk signs burstable deals only within its limit; the player can
   set the limit instead (S.slAuto.ob). Placeholders until built (tasks group 4); the names below are the interface.
   obSold(c): burst room sold at c, Gbps. obRoom(c): room out of c tonight, Gbps (worked out once a day).
   obRatio(c,o): c's overbooking, with offer o signed if given. obLimit(): the desk's limit now (salesperson or override).
   obFix(s): saves. */
function obSold(c){return S.biz.reduce((a,b)=>a+(isBurst(b)&&b.city===c?b.port-b.bw:0),0);}
function obRoom(c){return Infinity;}
function obRatio(c,o){return 0;}
function obLimit(){return Infinity;}
function obFix(s){}
