"""Build data/thailand/sights.json and data/thailand/bg_rating.json.
Ratings: Google Maps (PlacesSearch), checked 2026-11-30. HotelSearch review counts are not used.
Prices: bgoperator.ru (data/thailand/bg_tour_hotels.json). Nothing invented."""
import json, re, math, collections
D='data/thailand/'
CHK='2026-11-30'
GM='Google Maps'; # id -> rating, reviews, Google Maps listing name (checked 2026-11-30, PlacesSearch)
# Only listings whose name/address match the BG hotel. Google Hotels numbers are not used:
# several big Pattaya hotels were stuck at 4.5/1007 or similar in HotelSearch.
R={
 "quarter_09_beach": (3.8, 212, "Quarter 09 Beach", "125/19 Jomtien Beach Rd, Muang Pattaya"),
 "palette_jomtien_longstay": (3.6, 479, "Jomtien longstay hotel (то же здание: Palette Jomtien Longstay, 403/28 Moo 12 Jomtien Beach Road)", "403/28 Moo 12 Jomtien Beach Road, Nongprue Banglamung"),
 "constancy_jomtien_pattaya_hotel": (3.9, 58, "Constancy Jomtien Pattaya Hotel", "20/14, Tambon Na Chom Thian, Sattahip"),
 "the_jomtien_twelve_boutique_hotel": (3.9, 497, "The Jomtien Twelve", "240/12 Moo 12 Jomtiensaineung Rd"),
 "sea_breeze_jomtien_resort": (3.9, 2436, "Sea Breeze Jomtien Resort", "347/5 Jomtiensaineung Rd"),
 "seaside_jomtien_beach_resort": (4.3, 406, "Seaside Jomtien Beach Pattaya", "309/47-48 Moo 12, Muang Pattaya"),
 "golden_jomtien_beach": (4.0, 318, "Golden Jomtien Beach Hotel", "250/338 Soi Jomtien 16"),
 "d_varee_jomtien_beach": (4.1, 5628, "D Varee Jomtien Beach Pattaya Hotel", "457 Moo 12 Jomtien Beach Rd"),
 "coco_beach_hotel_jomtien_pattaya": (4.0, 442, "Coco Beach Hotel Jomtien Pattaya", "31/71 Jomtiensaineung Rd"),
 "grand_jomtien_palace_hotel": (4.2, 2548, "Grand Jomtien Palace Hotel", "356 Jomtien Beach Rd"),
 "jomtien_plaza_residence": (3.7, 601, "Jomtien Plaza Residence", "500/5 Thappraya Rd"),
 "centara_life_maris_resort_jomtien": (4.3, 5553, "Centara Life Maris Resort Jomtien Pattaya", "94 Moo 1, Na Chom Thian, Sattahip"),
 "bay_beach_resort_jomtien": (3.9, 1366, "Bay Beach Resort", "132/3, 277/9 Moo 12, 14 Jomtiensaineung Rd"),
 "jomtien_palm_beach": (4.2, 6985, "Jomtien Palm Beach Hotel & Resort", "408 Moo 12 Jomtien Beach Rd"),
 "sea_crest_by_jomtien": (4.2, 221, "sea crest by jomtien hotel", "249/16-18 Jomtien Road Soi 12"),
 "pinnacle_grand_jomtien_resort_beach_club": (4.1, 2878, "Pinnacle Grand Jomtien Resort", "37/2-11 Na Jomtien, Sukhumvit, Sattahip"),
 "fifth_pattaya_jomtien": (4.3, 1032, "Fifth Pattaya Jomtien", "75/545 Jomtien Soi 5"),
 "jomtien_thani_hotel": (4.2, 1338, "Jomtien Thani Hotel", "75/261 Moo 12 Jomtiensaineung Rd"),
 "wyndham_jomtien_pattaya": (4.7, 546, "Wyndham Jomtien Pattaya", "555/5 Sukhumvit Rd, Na Chom Thian"),
 "u_jomtien_pattaya": (4.5, 1259, "U Jomtien Pattaya", "101 Moo 1 Jomtiensaineung Rd, Na Chom Thian"),
 "the_standard_pattaya_na_jomtien": (4.6, 971, "The Standard, Pattaya Na Jomtien", "8, 12, Tambon Na Chom Thian, Sattahip"),
 "royal_heritage_pavilion": (3.9, 451, "Royal Heritage Pavilion Jomtien", "246/89 Moo 12 Jomtien Beach Rd"),
 "the_sanctuary_resort_pattaya_bw_signature_collection": (4.2, 2408, "The Sanctuary Resort Pattaya, BW Signature Collection", "352, 430 Moo 12 Phratamnak Soi 5"),
 "best_bella_pattaya": (4.1, 683, "Best Bella Pattaya", "38/32 Moo 5 Pattaya-Na Kluea Rd"),
 "grand_bella": (3.9, 5822, "Grand Bella Hotel Pattaya", "336/26 Moo 9, Nong Prue"),
 "lhc_hotel_resort": (4.5, 247, "LHC Hotel & Resort", "284/89 Soi Na Kluea 12"),
 "surestay_plus_by_best_western_t_pattaya": (4.3, 784, "SureStay Plus by Best Western T Pattaya", "80/5 Soi Durian Pattaya Sai 3"),
 "courtyard_by_marriott_north_pattaya": (4.4, 1080, "Courtyard by Marriott North Pattaya", "240/44-45 Soi Na Kluea 22"),
 "melia_pattaya_hotel": (4.6, 844, "Meliá Pattaya Hotel", "370 Moo 9 Nongprue, Muang Pattaya"),
 "hard_rock_hotel": (4.5, 5076, "Hard Rock Hotel Pattaya", "429 Moo 9 Thanon Pattayasaisong"),
 "somerset_pattaya": (4.6, 1070, "Somerset Pattaya", "528 Thanon Second Moo 10, Muang Pattaya"),
 "holiday_inn_pattaya": (4.7, 7629, "Holiday Inn Pattaya by IHG", "463/68, 463/99 Moo 9 Pattayasainueang"),
 "avani_pattaya_resort_spa": (4.6, 6335, "Avani Pattaya Resort", "218/2-3 Moo 10, Muang Pattaya"),
 "amari_pattaya": (4.6, 6677, "Amari Pattaya", "240 Beach Rd, Muang Pattaya"),
 "malibu_samed_resort": (4.0, 455, "Malibu Samed Resort", "77 Tambon Phe, Mueang Rayong"),
}
DISTRICT_FIX={"royal_heritage_pavilion":"jomtien"}  # карточка Google: Royal Heritage Pavilion Jomtien, Jomtien Beach Rd
def norm(s): return re.sub(r'[^a-z0-9 ]',' ',(s or '').lower().replace("'",' ')).split()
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
    r=dict(id=h['id'],name=h['name'],stars=h['stars'],district=DISTRICT_FIX.get(h['id'],h['district']),price_for_two_rub=h['min_price'],
           departure=h['departure'],nights=h['nights'],room=h['room'],price_source=h['source'],price_checked_at=CHK)
    if h['id'] in R:
        rt,rv,listing,addr=R[h['id']]
        r.update(rating=rt,reviews=rv,rating_source=GM,rating_checked_at=CHK,listing_name=listing,listing_address=addr)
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
 note='Оценки перепроверены 30.11.2026 по карточкам Google Maps (PlacesSearch). Совпадения по названию и адресу. Цифры Google Hotels не используем: у нескольких отелей Паттайи там повторялось 4.5 / 1007.',
 formula=dict(m=M,rating_weight=0.7,price_weight=0.3,
  text='Рейтинг Google сглажен по числу отзывов (байесовское среднее: к отзывам отеля добавляются 300 «виртуальных» отзывов со средней оценкой района), переведён в 0–10 (3.5★→0, 4.8★→10). Цена BG за двоих: самая низкая в районе → 10, самая высокая → 0. Итог = 70% рейтинг + 30% цена.'),
 hotels=sorted(rows,key=lambda r:(r['district'],-(r.get('score') or -1),r['price_for_two_rub'])))
json.dump(out,open(D+'bg_rating.json','w'),ensure_ascii=False,indent=1)
print(len(rows),'rated',sum('rating' in r for r in rows),'coords',sum('lat' in r for r in rows))
for dist in ('pattaya','jomtien','samet'):
    for r in [x for x in out['hotels'] if x['district']==dist and 'score' in x][:5]:
        print(dist,r['rank'],r['name'],r['stars'],r['rating'],r['reviews'],r['price_for_two_rub'],r['departure'],r['nights'],r['score'],r['badges'])
for r in rows:
  if 'rating' in r: print('  M',r['name'],'<-',r.get('listing_name'))
