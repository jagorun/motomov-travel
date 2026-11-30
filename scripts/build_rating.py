"""Build data/thailand/sights.json and data/thailand/bg_rating.json.
Ratings: Google (PlacesSearch / Google Hotels via HotelSearch), checked 2026-11-30.
Prices: bgoperator.ru (data/thailand/bg_tour_hotels.json). Nothing invented."""
import json, re, math, collections
D='data/thailand/'
CHK='2026-11-30'
GM='Google Maps'; GH='Google Hotels'
# name -> (rating, reviews, source)
R={
 'quarter 09 beach':(3.8,212,GH),'palette jomtien longstay':(3.6,479,GM),'constancy jomtien':(3.9,58,GM),
 'jomtien twelve':(3.9,497,GM),'sea breeze jomtien':(3.9,2436,GM),'seaside jomtien':(4.3,406,GH),
 'golden jomtien beach':(4.0,318,GH),'d varee jomtien':(4.1,5628,GM),'coco beach':(4.0,442,GM),
 'grand jomtien palace':(4.2,2548,GH),'jomtien plaza residence':(3.7,601,GM),'centara life maris':(4.0,334,GH),
 'bay beach resort':(3.9,1366,GM),'jomtien palm beach':(4.2,6985,GM),'sea crest':(4.2,221,GM),
 'pinnacle grand jomtien':(4.1,2878,GM),'fifth pattaya jomtien':(4.3,1032,GM),'fifth jomtien':(4.3,1032,GM),
 'jomtien thani':(4.2,1338,GM),'wyndham jomtien':(4.2,48,GH),'u jomtien':(4.5,1259,GM),
 'standard pattaya':(4.6,971,GM),'royal heritage pavilion':(3.9,451,GH),'sanctuary resort':(3.7,187,GH),
 'best bella':(4.1,683,GH),'grand bella':(3.9,5822,GH),'lhc hotel':(4.5,247,GH),'surestay plus':(4.5,119,GH),
 'courtyard':(4.4,195,GH),'melia pattaya':(4.6,230,GH),'let s hyde':(4.4,670,GH),'hilton pattaya':(4.6,1008,GH),
 'hard rock':(4.5,1007,GH),'arbour hotel':(4.9,13011,GH),'wave hotel':(4.7,273,GH),'somerset pattaya':(4.6,750,GH),
 'holiday inn pattaya':(4.5,1007,GH),'avani pattaya':(4.4,1001,GH),'cloud9 reloaded':(4.8,126,GH),
 'grande centre point pattaya':(4.6,1150,GH),'residence inn pattaya':(3.3,49,GH),'nexen':(4.6,77,GH),
 'amari pattaya':(4.4,1007,GH),'malibu':(4.0,455,GM),
}
def norm(s): return re.sub(r'[^a-z0-9 ]',' ',(s or '').lower().replace("'",' ')).split()
def match(name):
    n=' '.join(norm(name))
    best=None
    for k,v in R.items():
        if re.search(r'\b'+re.escape(k)+r'\b',n):
            if not best or len(k)>len(best[0]): best=(k,v)
    return best
geo={g['id']:g for g in json.load(open('/tmp/bg_geocode.json'))}
OKV={'hotel','resort','apartment','guest_house','hostel','motel','apartments'}
STOP={'hotel','resort','pattaya','jomtien','beach','the','and','by','spa','residence','koh','samet','samed','na','at','a','plus'}
cand={}
for i,g in geo.items():
    p=g.get('picked')
    if not p or p.get('osm_value') not in OKV: continue
    a=set(norm(g['name']))-STOP; b=set(norm(p['name']))-STOP
    if not a or not b or len(a&b)/len(a)<0.5: continue
    cand[i]=(round(p['lat'],6),round(p['lon'],6),p['name'])
cnt=collections.Counter((v[0],v[1]) for v in cand.values())
coords={i:v for i,v in cand.items() if cnt[(v[0],v[1])]==1 and 12.5<v[0]<13.0}
coords['malibu_samed']=coords.get('malibu_samed',(12.555261,101.451157,'Google Maps'))
rows=[]
for h in json.load(open('/tmp/bg_rate_hotels.json')):
    if h['district'] not in ('pattaya','jomtien','samet'): continue
    m=match(h['name'])
    r=dict(id=h['id'],name=h['name'],stars=h['stars'],district=h['district'],price_for_two_rub=h['min_price'],
           departure=h['departure'],nights=h['nights'],room=h['room'],price_source=h['source'],price_checked_at=CHK)
    if m:
        r.update(rating=m[1][0],reviews=m[1][1],rating_source=m[1][2],rating_checked_at=CHK,rating_match=m[0])
    if h['id'] in coords or (h['district']=='samet'):
        c=coords.get(h['id']) or coords['malibu_samed']
        r.update(lat=c[0],lon=c[1],coord_source='OpenStreetMap (Photon), объект «%s»'%c[2] if c[2]!='Google Maps' else 'Google Maps')
    rows.append(r)
# formula
M=300
for dist in ('pattaya','jomtien','samet'):
    grp=[r for r in rows if r['district']==dist]
    rated=[r for r in grp if 'rating' in r]
    if not rated: continue
    C=sum(r['rating']*r['reviews'] for r in rated)/sum(r['reviews'] for r in rated)
    ps=[r['price_for_two_rub'] for r in rated]; lo,hi=min(ps),max(ps)
    for r in rated:
        adj=(r['reviews']*r['rating']+M*C)/(r['reviews']+M)
        r['rating_adj']=round(adj,2)
        rs=max(0,min(10,(adj-3.5)/(4.8-3.5)*10))
        pr=10 if hi==lo else 10*(hi-r['price_for_two_rub'])/(hi-lo)
        r['score']=round(0.7*rs+0.3*pr,1)
    rated.sort(key=lambda r:-r['score'])
    cheap=sorted(rated,key=lambda r:r['price_for_two_rub'])
    for r in rated: r['badges']=[]
    best_val=max(rated,key=lambda r:r['rating_adj']/ (r['price_for_two_rub']/1e5))
    best_val['badges'].append('value')
    for r in rated:
        if r['rating']>=4.5 and r['reviews']>=100: r['badges'].append('top_rated')
    for i,r in enumerate(rated): r['rank']=i+1
NEAR={'quarter_09_beach','malibu_samed'}
for r in rows:
    if r['id'] in NEAR: r.setdefault('badges',[]).append('beach')
out=dict(checked_at=CHK,checked_at_tz='Europe/Moscow',
 formula=dict(m=M,rating_weight=0.7,price_weight=0.3,
  text='Рейтинг Google сглажен по числу отзывов (байесовское среднее: к отзывам отеля добавляются 300 «виртуальных» отзывов со средней оценкой района), переведён в 0–10 (3.5★→0, 4.8★→10). Цена BG за двоих: самая низкая в районе → 10, самая высокая → 0. Итог = 70% рейтинг + 30% цена.'),
 hotels=sorted(rows,key=lambda r:(r['district'],-(r.get('score') or -1),r['price_for_two_rub'])))
json.dump(out,open(D+'bg_rating.json','w'),ensure_ascii=False,indent=1)
print(len(rows),'rated',sum('rating' in r for r in rows),'coords',sum('lat' in r for r in rows))
for dist in ('pattaya','jomtien','samet'):
    for r in [x for x in out['hotels'] if x['district']==dist and 'score' in x][:5]:
        print(dist,r['rank'],r['name'],r['stars'],r['rating'],r['reviews'],r['price_for_two_rub'],r['departure'],r['nights'],r['score'],r['badges'])
for r in rows:
  if 'rating' in r: print('  M',r['name'],'<-',r['rating_match'])
