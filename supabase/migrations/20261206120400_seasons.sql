-- 2027 pencereleri (uygulamadaki gömülü yedekle aynı: src/core/seasons.ts).
insert into public.seasons (pack, regions, feature_from, feature_to, first_day, days) values
  ('newyear', '{*}', '2026-12-01', '2027-01-15', null, null),
  ('valentine', '{*}', '2027-01-15', '2027-02-14', null, null),
  ('ramadan', '{TR,AZ,SA,AE,QA,KW,BH,OM,YE,JO,LB,SY,IQ,IR,PS,EG,LY,TN,DZ,MA,SD,ID,MY,BN,PK,BD,AF,KZ,UZ,TM,KG,TJ,BA,AL,XK,MV,SN,ML,NE,NG,SO}',
    '2027-01-25', '2027-03-12', '2027-02-08', 30),
  ('easter', '{US,CA,MX,BR,AR,CL,CO,PE,GB,IE,DE,FR,IT,ES,PT,NL,BE,LU,AT,CH,DK,SE,NO,FI,IS,PL,CZ,SK,HU,RO,BG,GR,CY,HR,SI,RS,EE,LV,LT,UA,AU,NZ,ZA,PH}',
    '2027-03-01', '2027-03-28', null, null),
  ('newyear', '{*}', '2027-12-01', '2028-01-15', null, null);
