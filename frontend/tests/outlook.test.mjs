import test from "node:test";
import assert from "node:assert/strict";
import {adjust,capacity,history} from "../src/app/outlook-math.ts";

const trip=(start,finish)=>({start,finish,kind:"RENTAL",status:"COMPLETED"});
test("Month boundaries and maintenance",()=>{
  const blocked={kind:"MAINTENANCE",start:"2028-02-20",finish:null};
  assert.deepEqual(capacity([trip("2028-01-25","2028-02-04"),blocked],2028,2),{available:19,booked:3});
  assert.equal(capacity([blocked],2028,3).available,0);
});
test("Use completed days only after sufficient history",()=>{
  const events=[trip("2026-01-01","2026-01-05"),trip("2026-02-10","2026-02-10")];
  assert.equal(history(events,"2026-04-01").share,null);
  events.push(trip("2026-03-01","2026-03-05"));
  assert.equal(history(events,"2026-04-01").share,.1);
});
test("Price pressure and adjustment limits",()=>{
  assert.equal(adjust(300,1,.6,.6),300);
  assert.equal(adjust(300,1,.9,.6),327);
  assert.equal(adjust(300,2,.9,.6),360);
  assert.equal(adjust(300,.1,0,.6),240);
});
