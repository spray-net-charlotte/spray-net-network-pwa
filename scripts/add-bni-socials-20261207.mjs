// Public business accounts checked against company websites on December 7.
// No private BNI profile data, employee contacts, addresses or follow records.
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {accountUrl,validateSocial,socialCompanies} from '../site/social-model.js';
import {unknownVisit} from '../site/visits.js';
const base=new URL('../site/data/',import.meta.url),day='2026-12-07';
const read=async name=>JSON.parse(await readFile(new URL(name,base),'utf8'));
const d=await read('directory.json'),s=await read('social.json'),m=await read('mailing.json');
const additions=[
 {name:'J. Elle Design',category:'kitchen',subcategory:'Interior design and renovation project management',website:'https://jelledesign.net/',services:'Interior design, renovation project management, new-construction design and staging.',accounts:['https://www.facebook.com/jelledesign/','http://instagram.com/jelledesign','https://www.youtube.com/user/jelledesign']},
 {name:'Jennifer Vick & Co.',category:'real_estate',subcategory:'Residential real estate team',website:'https://www.jennifervickco.com/',services:'Residential home buying and selling, home valuation and concierge services.',accounts:['https://www.facebook.com/jennifervickco/','https://www.instagram.com/jennifervickco/?hl=en','https://www.youtube.com/channel/UC44gVtG3HjIuCnzTh8Wt4Cw']},
 {name:'Blue Fox Roofing & Renovations',category:'other',subcategory:'Roofing and gutters',website:'https://www.bluefoxroofing.com/',services:'Roof inspections, repairs and replacement, gutters, skylights and storm-damage restoration.',accounts:['https://www.facebook.com/BlueFoxRoofing/','https://www.instagram.com/bluefoxroofing/','https://www.youtube.com/@bluefoxroofing']},
 {name:'Coley Clean Co',category:'other',subcategory:'Home and property cleaning',website:'https://coleycleanco.com/',services:'Recurring and deep house cleaning, move-in and move-out cleans, rental turnovers and property cleaning.',accounts:['https://www.facebook.com/profile.php?id=61593887756492','https://www.instagram.com/coleycleanco/','https://www.tiktok.com/@coley.clean.co']},
 {name:'Guaranteed Plumbing & Construction',category:'other',subcategory:'Residential plumbing',website:'https://guaranteedplumbingnc.com/',services:'Plumbing repairs, water heaters, filtration, drain cleaning and repiping.',accounts:['https://www.facebook.com/100144436072391','https://www.instagram.com/Guaranteedplumbingclt']},
 {name:'OrganizeME Home Organization',category:'other',subcategory:'Professional organization and move management',website:'https://www.organizemehelp.com/',services:'Home and small-business organizing, decluttering, packing, moving preparation and new-space setup.',accounts:['https://www.instagram.com/organizeme.help/','http://facebook.com/OrganizeME.help/']},
 {name:'Square Cow Moovers – South Charlotte',category:'other',subcategory:'Moving services',website:'https://squarecowmovers.com/locations/south-charlotte/',services:'Residential and commercial moving, packing, unpacking and labor-only moving help.',scope:'brand',accounts:['https://www.facebook.com/SquareCowMovers','https://www.instagram.com/squarecowmoovers/','https://www.linkedin.com/company/square-cow-moovers','https://www.youtube.com/channel/UCqAjHkUVXfT3-xPKoFrFQFw']},
 {name:'Nancy Rosenfeld – Atlantic Coast Mortgage',category:'professional',subcategory:'Residential mortgage advisor',website:'https://www.atlanticcoastmortgage.com/lo/nancy-rosenfeld/',services:'Home-purchase financing, mortgage guidance and refinancing.',accounts:['https://www.facebook.com/NancyRosenfeldACM']},
 {name:'Lodestone Real Estate',category:'real_estate',subcategory:'Residential real estate team',website:'https://www.lodestonerealestate.com/',services:'Residential home buying, selling and real-estate investing.',source:'https://www.linkedin.com/company/lodestone-real-estate',possible:true,accounts:['https://www.linkedin.com/company/lodestone-real-estate']}
];
let next=Math.max(...d.companies.map(c=>c.id))+1;let created=0,added=0;
for(const seed of additions){
 let company=d.companies.find(c=>c.name===seed.name);
 const source=seed.source||seed.website;
 if(!company){
  company={id:next++,name:seed.name,category:seed.category,subcategory:seed.subcategory,city:'',state:'',zip:'',website:seed.website,email:null,phone:null,services:seed.services,serviceArea:null,verified:day,people:[],sources:[{url:source,type:seed.possible?'public professional company profile':'company website',date:day}],shortlist:null,visit:{...unknownVisit}};
  if(company.id>=1000000)throw Error('Referral ID space exhausted');
  d.companies.push(company);created++;
 }
 let review=s.reviews.find(r=>r.companyId===company.id);
 if(!review){review={companyId:company.id,checkedOn:day,status:'checked',notes:'Public business account links reviewed for the BNI referral follow queue. Follow progress is recorded separately; no follows were performed.',sources:[],accounts:[]};s.reviews.push(review);}
 if(!review.sources.includes(source))review.sources.push(source);
 for(const raw of seed.accounts){
  const canonical=accountUrl(raw);if(!canonical)throw Error('Unsupported social URL: '+raw);
  if(review.accounts.some(a=>a.url===canonical.url))continue;
  review.accounts.push({...canonical,evidence:seed.possible?'possible':'website_linked',scope:seed.scope||'business',source,notes:seed.scope==='brand'?'Shared Square Cow brand account linked by the South Charlotte location page; a separate local account is not established.':seed.possible?'Public LinkedIn company profile identifies Lodestone Real Estate, its business website and Alison Alston. Not linked from the reviewed business homepage; confirm the match before following.':'Business/professional account linked by the company website. Activity and current account control have not been independently verified.'});added++;
 }
}
d.counts.companies=d.companies.length;d.counts.people=d.companies.reduce((n,c)=>n+c.people.length,0);
d.publishedAt=new Date().toISOString();
d.snapshotId=createHash('sha256').update(JSON.stringify(d.companies)).digest('hex').slice(0,12);
s.publishedAt=day;
validateSocial(s,socialCompanies(d,m));
await writeFile(new URL('directory.json',base),JSON.stringify(d)+'\n');
await writeFile(new URL('social.json',base),JSON.stringify(s,null,2)+'\n');
console.log(`Added ${created} company records and ${added} social links. No follow-progress records changed.`);
