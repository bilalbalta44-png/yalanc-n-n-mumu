(function (YM) {
    'use strict';

    YM.questionPacks = {
        "gunluk": {
            id: "gunluk",
            name: "Günlük & Eğlenceli",
            icon: "😂",
            isNsfw: false,
            questions: [
                { real: "Günde ortalama kaç saat uyuyorsun?", fake: "Haftada kaç kez dışarıda yemek yiyorsun?", hint: "Sayı söyle" },
                { real: "En son kaç gün önce duş aldın?", fake: "En son kaç gün önce spor yaptın?", hint: "Sayı söyle" },
                { real: "Telefonunun şarjı yüzde kaçta panik olursun?", fake: "100 üzerinden kendini ne kadar şanslı görüyorsun?", hint: "Sayı söyle" },
                { real: "Sabah alarmını kaç kez ertelersin?", fake: "Günde kaç bardak çay veya kahve içersin?", hint: "Sayı söyle" },
                { real: "Hayatında kaç kez kırık veya alçı yaşadın?", fake: "Hayatında kaç farklı şehre seyahat ettin?", hint: "Sayı söyle" },
                { real: "Bir oturuşta en fazla kaç dilim pizza yersin?", fake: "Günde ortalama kaç saat telefona bakıyorsun?", hint: "Sayı söyle" },
                { real: "Evde tek başına kaldığında en çok ne yaparsın?", fake: "Sıkıldığında internette en çok ne izlersin?", hint: "Kısa cevap" },
                { real: "Asla yiyemeyeceğin yemek hangisi?", fake: "Her gün yesen bıkmayacağın yemek hangisi?", hint: "Yemek adı" },
                { real: "Tatile çıkacak olsan ilk gideceğin yer neresi?", fake: "Asla yaşamak istemeyeceğin şehir neresi?", hint: "Yer / Şehir" },
                { real: "Çocukken en çok korktuğun şey neydi?", fake: "Şu an seni en çok sinir eden şey ne?", hint: "Kısa cevap" },
                { real: "Piyangodan büyük ikramiye çıksa alacağın ilk şey?", fake: "Geçen ay gereksiz yere para harcadığın son şey?", hint: "Eşya / Şey" },
                { real: "Dünyada sadece 1 hayvanı evcilleştirebilsen hangisi?", fake: "Karşına çıksa en çok korkacağın hayvan hangisi?", hint: "Hayvan adı" },
                { real: "En son izlediğin ve çok beğendiğin film/dizi?", fake: "Herkes bayılıyor ama senin abartılmış bulduğun film/dizi?", hint: "Film / Dizi" },
                { real: "Bir süper gücün olsa ne olsun isterdin?", fake: "İnsanlarda en sinir olduğun özellik ne?", hint: "Kısa cevap" },
                { real: "Kahvaltıda olmazsa olmaz dediğin şey?", fake: "Gece acıkınca gizlice yediğin şey?", hint: "Yiyecek" },
                { real: "Haftada kaç saat dizi veya YouTube izliyorsun?", fake: "Ayakkabı numaran kaç?", hint: "Sayı söyle" },
                { real: "Telefonunda şu an kaç okunmamış bildirim/mesaj var?", fake: "Cüzdanında şu an kaç TL nakit var?", hint: "Sayı söyle" },
                { real: "Bir günlüğüne hangi ünlünün yerinde olmak isterdin?", fake: "Sokakta görsen fotoğraf çekilmeyeceğin ünlü kim?", hint: "Ünlü adı" },
                { real: "En çok kullandığın uygulama hangisi?", fake: "Telefonundan silsen hayatının güzelleşeceği uygulama?", hint: "Uygulama" },
                { real: "Sence en güzel mevsim hangisi?", fake: "Sence en gereksiz gün (Pazartesi, Salı...) hangisi?", hint: "Tek kelime" }
            ]
        },
        "sosyal": {
            id: "sosyal",
            name: "Masa & İtiraf",
            icon: "👀",
            isNsfw: false,
            questions: [
                { real: "Bu masadaki en geç kalan kişi kim?", fake: "Bu masadaki en güvenilir kişi kim?", hint: "Masadan biri" },
                { real: "Bu masada ıssız adaya düşsen yanına alacağın kişi?", fake: "Bu masada zombi istilasında ilk elenecek kişi?", hint: "Masadan biri" },
                { real: "Bu masadaki en çok dedikodu seven kişi kim?", fake: "Bu masadaki en iyi sır tutan kişi kim?", hint: "Masadan biri" },
                { real: "Bu masada en çabuk sinirlenen kişi kim?", fake: "Bu masada en sakin ve sabırlı kişi kim?", hint: "Masadan biri" },
                { real: "Bu masada hesabı ödememek için tuvalete kaçacak kişi?", fake: "Bu masada en cömert kişi kim?", hint: "Masadan biri" },
                { real: "Bu masada en iyi yalan söyleyen kişi kim?", fake: "Bu masada yalan söylerken hemen yüzü kızaran kişi kim?", hint: "Masadan biri" },
                { real: "Bu masada en çok telefonuna bakan kişi kim?", fake: "Bu masada mesajlara en geç dönen kişi kim?", hint: "Masadan biri" },
                { real: "Bu masada bir gün kesin zengin olacak kişi kim?", fake: "Bu masada parayı en hızlı bitiren kişi kim?", hint: "Masadan biri" },
                { real: "Bu masada polis çevirse ilk panik yapacak kişi kim?", fake: "Bu masada kavgada en öne atlayacak kişi kim?", hint: "Masadan biri" },
                { real: "Bu masadaki en komik insan kim?", fake: "Bu masadaki en soğuk espri yapan kişi kim?", hint: "Masadan biri" },
                { real: "Bu masada en dağınık oda kime aittir?", fake: "Bu masada en temizlik hastası kişi kim?", hint: "Masadan biri" },
                { real: "Bu masada gizli bir süper kahraman olsa kim olurdu?", fake: "Bu masada bir dizide kötü karakter olsa kim oynardı?", hint: "Masadan biri" },
                { real: "Bu masada en çabuk aşık olan kişi kim?", fake: "Bu masada en zor beğenen kişi kim?", hint: "Masadan biri" },
                { real: "Bu masada en iyi yemek yapan kişi kim?", fake: "Bu masada yumurta bile kıramayacak kişi kim?", hint: "Masadan biri" },
                { real: "Bu masada şöhret olsa ilk bizi unutacak kişi kim?", fake: "Bu masada başın sıkışınca gece 3'te arayacağın kişi kim?", hint: "Masadan biri" },
                { real: "Bu masada en çok drama çıkaran kişi kim?", fake: "Bu masada ortamı hep toparlayan kişi kim?", hint: "Masadan biri" },
                { real: "Bu masada araba kullanırken en çok söven kişi kim?", fake: "Bu masada en iyi şoför kim?", hint: "Masadan biri" },
                { real: "Bu masada kesin bir gün viral olacak kişi kim?", fake: "Bu masada sosyal medyayı en dede gibi kullanan kişi kim?", hint: "Masadan biri" }
            ]
        },
        "puanlama": {
            id: "puanlama",
            name: "1'den 10'a Puanla",
            icon: "🔢",
            isNsfw: false,
            questions: [
                { real: "1-10 arası şoförlüğüne kaç puan verirsin?", fake: "1-10 arası yemek yapma yeteneğine kaç puan verirsin?", hint: "1-10 puan" },
                { real: "1-10 arası ne kadar kıskanç birisin?", fake: "1-10 arası ne kadar romantik birisin?", hint: "1-10 puan" },
                { real: "1-10 arası stresle baş etme gücün kaç?", fake: "1-10 arası sabah uyanma zorluğun kaç?", hint: "1-10 puan" },
                { real: "1-10 arası ne kadar iyi yalan söylersin?", fake: "1-10 arası ne kadar iyi sır tutarsın?", hint: "1-10 puan" },
                { real: "1-10 arası dans yeteneğin kaç?", fake: "1-10 arası şarkı söyleme yeteneğin kaç?", hint: "1-10 puan" },
                { real: "1-10 arası ne kadar inatçısın?", fake: "1-10 arası ne kadar sabırlısın?", hint: "1-10 puan" },
                { real: "1-10 arası paranı yönetme becerin kaç?", fake: "1-10 arası alışveriş bağımlılığın kaç?", hint: "1-10 puan" },
                { real: "1-10 arası korku filmi izleme cesaretin kaç?", fake: "1-10 arası yükseklik korkun kaç?", hint: "1-10 puan" },
                { real: "1-10 arası giyim tarzına kaç puan verirsin?", fake: "1-10 arası fotoğraf çekilme becerine kaç verirsin?", hint: "1-10 puan" },
                { real: "1-10 arası fiziksel olarak ne kadar formdasın?", fake: "1-10 arası tembellik seviyen kaç?", hint: "1-10 puan" },
                { real: "1-10 arası ilk buluşmada ne kadar gerilirsin?", fake: "1-10 arası topluluk önünde konuşma özgüvenin kaç?", hint: "1-10 puan" },
                { real: "1-10 arası bir tartışmada özür dileme ihtimalin kaç?", fake: "1-10 arası haksız olsan bile üste çıkma ihtimalin kaç?", hint: "1-10 puan" },
                { real: "1-10 arası eski sevgiliyi stalklama ihtimalin kaç?", fake: "1-10 arası telefon şifreni paylaşma rahatlığın kaç?", hint: "1-10 puan" },
                { real: "1-10 arası arkadaş grubunu satma ihtimalin kaç?", fake: "1-10 arası arkadaşların için kavga etme ihtimalin kaç?", hint: "1-10 puan" },
                { real: "1-10 arası şansına kaç puan verirsin?", fake: "1-10 arası zekana kaç puan verirsin?", hint: "1-10 puan" },
                { real: "1-10 arası ne kadar kin tutarsın?", fake: "1-10 arası ne kadar çabuk affedersin?", hint: "1-10 puan" }
            ]
        },
        "cesur": {
            id: "cesur",
            name: "+18 Cesur & Acımasız",
            icon: "🔥",
            isNsfw: true,
            questions: [
                { real: "Bu masada en çok flörtleşen / çapkın kişi kim?", fake: "Bu masada en masum görünüp en fena olan kişi kim?", hint: "Masadan biri" },
                { real: "Bu masada eski sevgilisine gece sarhoş mesaj atacak kişi?", fake: "Bu masada en takıntılı aşık kim?", hint: "Masadan biri" },
                { real: "1-10 arası yatakta özgüvenine kaç puan verirsin?", fake: "1-10 arası yalan söylerken soğukkanlılığına kaç verirsin?", hint: "1-10 puan" },
                { real: "İlk buluşmada asla tahammül edemeyeceğin şey ne?", fake: "Birinde seni en çok çeken detay ne?", hint: "Kısa cevap" },
                { real: "Hayatında kaç kişiyi gerçekten sevdin?", fake: "Hayatında kaç kişiyi ghostladın (görmezden geldin)?", hint: "Sayı söyle" },
                { real: "Bu masada telefon galerisi açılsa en çok utanacak kişi kim?", fake: "Bu masada arama geçmişi en tuhaf kişi kim?", hint: "Masadan biri" },
                { real: "1-10 arası ne kadar kıskanç ve toksik bir partner olursun?", fake: "1-10 arası ne kadar tutkulu bir partner olursun?", hint: "1-10 puan" },
                { real: "Bu masada bir gecelik kaçamak yapmaya en yatkın kişi kim?", fake: "Bu masada ilk evlenecek kişi kim?", hint: "Masadan biri" },
                { real: "Kaç yaşında ilk kez aşık oldun?", fake: "En uzun ilişkin kaç ay/yıl sürdü?", hint: "Sayı söyle" },
                { real: "Bu masada içince en çok sapıtan kişi kim?", fake: "Bu masada içince en çok ağlayan / dertlenen kişi kim?", hint: "Masadan biri" },
                { real: "1-10 arası reddedilme korkun kaç?", fake: "1-10 arası ilk adımı atma cesaretin kaç?", hint: "1-10 puan" },
                { real: "Bu masada en çok yalan söyleyip sevgilisini kandırabilecek kişi?", fake: "Bu masada en sadık partner kim olur?", hint: "Masadan biri" },
                { real: "Sence bir ilişkide en büyük kırmızı bayrak (red flag) ne?", fake: "Sende bulunan en büyük kırmızı bayrak ne?", hint: "Kısa cevap" },
                { real: "Bu masada gizli bir OnlyFans açsa en çok kazanacak kişi?", fake: "Bu masada kesin zengin biriyle evlenecek kişi?", hint: "Masadan biri" },
                { real: "1-10 arası flört etme yeteneğine kaç puan verirsin?", fake: "1-10 arası mesajlaşmada soğukluk seviyene kaç verirsin?", hint: "1-10 puan" },
                { real: "Bu masada en acımasız ve patavatsız kişi kim?", fake: "Bu masada en çok yalakalık yapan kişi kim?", hint: "Masadan biri" }
            ]
        }
    };

    YM.questionPackOrder = ['gunluk', 'sosyal', 'puanlama', 'cesur'];

    YM.getSafeQuestionPackIds = function () {
        return YM.questionPackOrder.filter(function (id) {
            return !YM.questionPacks[id].isNsfw;
        });
    };

    YM.getQuestionPool = function (packIds) {
        var pool = [];
        packIds.forEach(function (id) {
            var pack = YM.questionPacks[id];
            if (!pack) return;
            pack.questions.forEach(function (q, idx) {
                pool.push({
                    key: 'q::' + id + '::' + idx,
                    packId: id,
                    packName: pack.name,
                    packIcon: pack.icon,
                    real: q.real,
                    fake: q.fake,
                    hint: q.hint || 'Kısa cevap'
                });
            });
        });
        return pool;
    };
})(window.YM = window.YM || {});
