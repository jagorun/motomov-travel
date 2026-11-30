import json
C='2026-11-30'
WV_P='https://en.wikivoyage.org/wiki/Pattaya'; WV_J='https://en.wikivoyage.org/wiki/Jomtien'
WV_L='https://en.wikivoyage.org/wiki/Ko_Lan'; WV_S='https://en.wikivoyage.org/wiki/Ko_Samet'
SB='https://sbexcursion.com/koh-larn-guide/'; CO='https://www.cocoonsamet.com/'
NOM='OpenStreetMap Nominatim'
S=[
# kind, id, name_ru, group, lat, lon, coord_src, rating, reviews, why, why_src
('sight','sanctuary_of_truth','Святилище Истины','pattaya',12.972614,100.888975,'Wikivoyage',4.7,51335,'Огромный резной деревянный храм у моря, строится с 1981 года; вход 500 ฿.',WV_P),
('sight','big_buddha','Холм Большого Будды (Wat Phra Yai)','pattaya',12.9139,100.8687,'Wikivoyage',4.6,17168,'Самый большой Будда Паттайи и одна из лучших смотровых на залив, закаты; вход бесплатный.',WV_P),
('sight','walking_street','Walking Street','pattaya',12.92633,100.87292,'Wikivoyage',4.3,53886,'Главная ночная улица Паттайи — приходить вечером.',WV_P),
('sight','jomtien_night_market','Ночной рынок Джомтьен','jomtien',12.891753,100.874605,NOM,4.4,9892,'Уличная еда и сувениры по вечерам у пляжа Джомтьен.','https://www.google.com/maps/search/?api=1&query=Jomtien+Night+Market'),
('sight','thepprasit_market','Ночной рынок Тепразит','pattaya',12.908441,100.893003,NOM,4.5,6463,'Большой ночной рынок с едой, работает по пятницам–воскресеньям.','https://www.google.com/maps/search/?api=1&query=Thepprasit+Night+Market'),
('sight','tien_viewpoint','Смотровая над пляжем Тиен, Ко Лан','ko_larn',12.915838,100.768109,'Google plus code WQ89+86Q',4.6,874,'Вид на пляж Тиен и западный берег Ко Лана.','https://www.google.com/maps/search/?api=1&query=7P42WQ89%2B86Q'),
('sight','tawaen_viewpoint','Смотровая Таваен, Ко Лан','ko_larn',12.920088,100.776859,'Google plus code WQCG+2PQ',4.6,813,'Панорама залива Таваен с холма над пляжем.','https://www.google.com/maps/search/?api=1&query=7P42WQCG%2B2PQ'),
('beach','jomtien_beach','Пляж Джомтьен','jomtien',12.877266,100.884372,NOM,4.1,7041,'Спокойнее Паттайи: 5 км песка, тенистая набережная, зоны для купания.',WV_J),
('beach','dongtan_beach','Пляж Донгтан','jomtien',12.901852,100.863027,NOM,4.4,1938,'Тихий пляж в северном конце Джомтьена, набережная с тенью.','https://www.google.com/maps/search/?api=1&query=Dongtan+Beach'),
('beach','wong_amat_beach','Пляж Вонгамат','pattaya',12.962596,100.884486,NOM,4.4,877,'Самый спокойный пляж Паттайи, на севере у Наклуа.','https://www.google.com/maps/search/?api=1&query=Wong+Amat+Beach'),
('beach','tawaen_beach','Пляж Таваен, Ко Лан','ko_larn',12.92495,100.77807,'Wikivoyage',4.5,3380,'Самый оживлённый пляж острова: вся инфраструктура и пирс.',SB),
('beach','samae_beach','Пляж Самае, Ко Лан','ko_larn',12.912846,100.768819,'Wikivoyage',4.5,7295,'Широкий песок и закаты.',SB),
('beach','tien_beach','Пляж Тиен, Ко Лан','ko_larn',12.918399,100.770153,'Wikivoyage',None,None,'Спокойнее Таваена.',SB),
('beach','nual_beach','Пляж Нуал (обезьяний), Ко Лан','ko_larn',12.900834,100.778178,'Wikivoyage',4.4,3883,'Для купания и снорклинга; рядом живут обезьяны.',SB),
('beach','ao_phai_beach','Ао Пхай, Самет','ko_samet',12.56395,101.45765,'Wikivoyage',4.4,526,'Рестораны и компания; ночью бывает шумно.',WV_S),
('beach','ao_prao_beach','Ао Прао, Самет','ko_samet',12.56963,101.44947,'Wikivoyage',None,None,'Тихий 400-метровый пляж с закатом на западном берегу.',WV_S),
]
out=dict(checked_at=C,checked_at_tz='Europe/Moscow',rating_source='Google Maps (оценка и число отзывов)',items=[])
for k,i,n,g,la,lo,cs,r,rv,w,ws in S:
    d=dict(id=i,kind=k,name_ru=n,group=g,lat=la,lon=lo,coord_source=cs,why=w,why_source=ws,checked_at=C)
    if r: d.update(rating=r,reviews=rv)
    out['items'].append(d)
json.dump(out,open('data/thailand/sights.json','w'),ensure_ascii=False,indent=1)
print(len(S))
