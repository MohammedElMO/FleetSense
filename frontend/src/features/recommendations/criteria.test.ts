import {it,expect} from "vitest";
import {grounded} from "./criteria";

it("drops invented preferences and preserves a French rental budget",()=>{
  expect(grounded("À Rabat, automatique pour 5 personnes, 400 MAD par jour",
    {city:"Rabat",gearbox:"Automatic",category:"SUV",fuel:"Diesel",brand:"Toyota",seats:7}))
    .toEqual({city:"Rabat",gearbox:"Automatic",seats:5,budget:400});
});
it("reads a grouped budget and ignores guessed seats",()=>{
  expect(grounded("Investir 800 000 MAD à Casablanca sur trois ans",
    {city:"Casablanca",budget:800,seats:5,gearbox:"Automatic"}))
    .toEqual({city:"Casablanca",budget:800000,years:3});
});
