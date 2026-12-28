'use strict';
/* What the overlay and the chooser both need to know about clothes and homes. The settings file may hold anything. */
const slotsOf=id=>{const {PETS,WEAR}=CursorPets;return PETS[id].kin?Object.keys(WEAR).filter(s=>s!=='body'||!PETS[id].bareBack):[]};
const outfitOf=(id,all)=>{const {WEAR}=CursorPets,o={},w=(all||{})[id]||{};for(const s of slotsOf(id))if(typeof w[s]==='string'&&Object.hasOwn(WEAR[s],w[s]))o[s]=w[s];return o};
const homeOf=id=>{const {PETS,Homes}=CursorPets,h=PETS[id].home||PETS[id].kin;return h&&Object.hasOwn(Homes,h)?h:null};
