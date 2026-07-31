"use client";
import { useState, useEffect, useCallback } from "react";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseAnonKey);

export default function SahaPanelPage() {
  const [sahaId, setSahaId] = useState(null); 
  const [sahaBilgi, setSahaBilgi] = useState(null); 

  // Sekme kontrolü: "rezervasyon", "analiz", "profil", "ilanlar"
  const [aktifSekme, setAktifSekme] = useState("rezervasyon"); 
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");

  const [loading, setLoading] = useState(true);
  const [tumRezervasyonlar, setTumRezervasyonlar] = useState([]); 
  const [kaporaStates, setKaporaStates] = useState({}); 

  // Detay gösterme modali için state'ler
  const [seciliRezervasyon, setSeciliRezervasyon] = useState(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  // Elden rezervasyon ekleme state'leri
  const [isAddModalOpen, setIsIlanModalOpen] = useState(false);
  const [addTarih, setAddTarih] = useState("");
  const [addSaat, setAddSaat] = useState("");
  const [addKaptanAdi, setAddKaptanAdi] = useState("");
  const [addTelefon, setAddTelefon] = useState("");
  const [addIsFiks, setAddIsFiks] = useState(false);

  // --- 🚀 TRANSFER İLANLARI STATE'LERİ ---
  const [transferIlanlari, setTransferIlanlari] = useState([]);
  const [yeniIlanKaptan, setYeniIlanKaptan] = useState("");
  const [yeniIlanTel, setYeniIlanTel] = useState("");
  const [yeniIlanPozisyon, setYeniIlanPozisyon] = useState("Herhangi");
  const [yeniIlanTarih, setYeniIlanTarih] = useState("");
  const [yeniIlanSaat, setYeniIlanSaat] = useState("16:00 - 17:00");
  const [yeniIlanAciklama, setYeniIlanAciklama] = useState("");
  const [ilanEklemeMesaji, setIlanEklemeMesaji] = useState("");

  // Profil sekmesi state'leri
  const [pSahaAdi, setPSahaAdi] = useState("");
  const [pSaatlikUcret, setPSaatlikUcret] = useState(0);
  const [pKaporaMiktari, setPKaporaMiktari] = useState(0);
  const [pIletisimNo, setPIletisimNo] = useState("");
  const [updateSuccess, setUpdateSuccess] = useState(false);

  // Şifre değiştirme state'leri
  const [yeniSifre, setYeniSifre] = useState("");
  const [sifreUpdateSuccess, setSifreUpdateSuccess] = useState(false);
  const [sifreUpdateError, setSifreUpdateError] = useState("");

  // AI Tavsiyeleri State'i
  const [aiTavsiyeler, setAiTavsiyeler] = useState([]);

  const bugun = new Date().toISOString().split('T')[0];

  const saatSablonu = [
    "16:00 - 17:00", "17:00 - 18:00", "18:00 - 19:00", 
    "19:00 - 20:00", "20:00 - 21:00", "21:00 - 22:00", 
    "22:00 - 23:00", "23:00 - 00:00", "00:00 - 01:00",
    "01:00 - 02:00", "02:00 - 03:00"
  ];

  const takvimGunleriniUret = () => {
    const gunler = [];
    const gunAdlari = ["Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"];
    for (let i = 0; i < 14; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      const isoTarih = d.toISOString().split('T')[0];
      const gunAdi = i === 0 ? "Bugün" : (i === 1 ? "Yarın" : gunAdlari[d.getDay()]);
      const formatliTarih = d.toLocaleDateString("tr-TR", { day: "2-digit", month: "2-digit" });
      gunler.push({ isoTarih, gunAdi, formatliTarih });
    }
    return gunler;
  };

  const takvimGunler = takvimGunleriniUret();

  useEffect(() => {
    if (typeof window !== "undefined") {
      const session = sessionStorage.getItem("sahapro_session");
      const kayitliSahaId = sessionStorage.getItem("sahapro_saha_id");

      if (session === "active_admin" && kayitliSahaId) {
        setSahaId(Number(kayitliSahaId));
        setIsLoggedIn(true);
      } else {
        setShowLoginModal(true);
      }

      const kayıtlıKaporalar = localStorage.getItem("sahapro_kapora_states");
      if (kayıtlıKaporalar) {
        setKaporaStates(JSON.parse(kayıtlıKaporalar));
      }
    }
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError("");

    const { data: yonetici, error } = await supabase
      .from("saha_yoneticileri")
      .select("saha_id")
      .eq("kullanici_adi", username)
      .eq("sifre", password)
      .single();

    if (error || !yonetici) {
      setAuthError("Kullanıcı adı veya şifre hatalı kaptan! Giriş reddedildi.");
      return;
    }

    sessionStorage.setItem("sahapro_session", "active_admin");
    sessionStorage.setItem("sahapro_saha_id", yonetici.saha_id);
    
    setSahaId(yonetici.saha_id);
    setIsLoggedIn(true);
    setShowLoginModal(false);
  };

  const handleLogout = () => {
    sessionStorage.removeItem("sahapro_session");
    sessionStorage.removeItem("sahapro_saha_id");
    setSahaId(null);
    setSahaBilgi(null);
    setIsLoggedIn(false);
    setShowLoginModal(true);
  };

  // AI Motoru
  const aiAnalizCalistir = useCallback((rezervasyonlarListesi, riskliler, atilOran) => {
    const tavsiyeler = [];
    
    if (atilOran > 50) {
      tavsiyeler.push({
        id: "atil-1",
        tip: "fiyat",
        baslik: "📉 Düşük Doluluk Oranı Saptandı",
        mesaj: `Sahanınızın bugünkü boş kalma oranı %${atilOran}. Özellikle gece 23:00'ten sonraki seanslarda doluluğu tetiklemek için indirim yapabilirsiniz.`
      });
    } else {
      tavsiyeler.push({
        id: "atil-2",
        tip: "oneri",
        baslik: "🔥 Premium Doluluk Başarısı",
        mesaj: "Tesis doluluk oranınız mükemmel gidiyor kanka!"
      });
    }

    if (riskliler.length > 0) {
      const enRiskliKaptan = riskliler[0][0];
      tavsiyeler.push({
        id: "risk-1",
        tip: "guvenlik",
        baslik: "🚨 Mükerrer İptal Saptandı (Riskli Oyuncu)",
        mesaj: `Kaptan ${enRiskliKaptan} sistemde birden fazla kez son dakika iptali yapmış. Kapora almadan kesinlikle onaylamayın.`
      });
    }

    const saatSayilari = {};
    rezervasyonlarListesi.forEach(r => {
      if (r.durum === "onaylandi") {
        saatSayilari[r.saat_slotu] = (saatSayilari[r.saat_slotu] || 0) + 1;
      }
    });
    
    const enPopulerSaatler = Object.entries(saatSayilari).sort((a, b) => b[1] - a[1]);
    if (enPopulerSaatler.length > 0) {
      tavsiyeler.push({
        id: "saat-1",
        tip: "strateji",
        baslik: "🎯 Altın Saatler Tespit Edildi",
        mesaj: `Tesisinizde en çok talep gören saat dilimi: **${enPopulerSaatler[0][0]}**.`
      });
    }

    setAiTavsiyeler(tavsiyeler);
  }, []);

  // Verileri çekme fonksiyonu
  const tumVerileriGetir = useCallback(async () => {
    if (!isLoggedIn || !sahaId) return;
    setLoading(true);

    const { data: sahaData } = await supabase
      .from("sahalar")
      .select("saatlik_ucret, kapora_miktari, saha_adi, iletisim_no")
      .eq("id", sahaId)
      .single();

    if (sahaData) {
      setSahaBilgi(sahaData);
      setPSahaAdi(sahaData.saha_adi || "");
      setPSaatlikUcret(sahaData.saatlik_ucret || 0);
      setPKaporaMiktari(sahaData.kapora_miktari || 0);
      setPIletisimNo(sahaData.iletisim_no || "");
    }
    
    const { data: genelData } = await supabase
      .from("rezervasyonlar")
      .select("*")
      .eq("saha_id", sahaId);
    
    const tumVeriler = genelData || [];
    setTumRezervasyonlar(tumVeriler);

    // --- 🚀 TRANSFER İLANLARINI ÇEKME VE GEÇMİŞ OLALARI SÜZME ---
    const { data: ilanData } = await supabase
      .from("transfer_ilanlari")
      .select("*")
      .eq("saha_id", sahaId)
      .gte("ilan_tarihi", bugun);

    if (ilanData) {
      const suAnkiSaat = new Date().toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
      const tazeIlanlar = ilanData.filter(ilan => {
        if (ilan.ilan_tarihi === bugun && ilan.saat_slotu) {
          const baslangicSaati = ilan.saat_slotu.split(" - ")[0];
          return baslangicSaati > suAnkiSaat;
        }
        return true;
      });
      setTransferIlanlari(tazeIlanlar);
    }

    const bugunOnaylilar = tumVeriler.filter(r => r.durum === "onaylandi" && r.tarih === bugun);
    const dOran = saatSablonu.length > 0 ? Math.round((bugunOnaylilar.length / saatSablonu.length) * 100) : 0;
    const aOran = 100 - dOran;

    const iptaller = {};
    tumVeriler.filter(r => r.durum === "iptal" || r.durum === "reddedildi").forEach(r => {
      iptaller[r.musteri_adi] = (iptaller[r.musteri_adi] || 0) + 1;
    });
    const risklilerList = Object.entries(iptaller).filter(([_, adet]) => adet >= 2);

    aiAnalizCalistir(tumVeriler, risklilerList, aOran);
    setLoading(false);
  }, [isLoggedIn, sahaId, bugun, aiAnalizCalistir]);

  useEffect(() => { tumVerileriGetir(); }, [tumVerileriGetir]);

  // --- 🚀 TRANSFER İLANI EKLEME FONKSİYONU ---
  const transferIlanEkle = async (e) => {
    e.preventDefault();
    if (!sahaId || !yeniIlanKaptan.trim() || !yeniIlanTarih) return;
    setIlanEklemeMesaji("");

    const { error } = await supabase
      .from("transfer_ilanlari")
      .insert([
        {
          saha_id: sahaId,
          kaptan_adi: yeniIlanKaptan,
          telefon_no: yeniIlanTel || "Gizli",
          pozisyon: yeniIlanPozisyon,
          ilan_tarihi: yeniIlanTarih,
          saat_slotu: yeniIlanSaat,
          aciklama: yeniIlanAciklama,
          durum: "aktif"
        }
      ]);

    if (error) {
      setIlanEklemeMesaji("⚠️ İlan eklenirken hata oluştu: " + error.message);
      return;
    }

    setIlanEklemeMesaji("🎉 İlan başarıyla tahtaya çakıldı!");
    setYeniIlanKaptan("");
    setYeniIlanTel("");
    setYeniIlanAciklama("");
    tumVerileriGetir();
    setTimeout(() => setIlanEklemeMesaji(""), 3000);
  };

  const transferIlanSil = async (id) => {
    const { error } = await supabase.from("transfer_ilanlari").delete().eq("id", id);
    if (!error) {
      tumVerileriGetir();
    }
  };

  const eldenRezervasyonKaydet = async (e) => {
    e.preventDefault();
    if (!sahaId || !addKaptanAdi.trim()) return;

    const { data, error } = await supabase
      .from("rezervasyonlar")
      .insert([
        {
          saha_id: sahaId,
          musteri_adi: addKaptanAdi,
          musteri_telefon: addTelefon || "Elden Girildi",
          tarih: addTarih,
          saat_slotu: addSaat,
          durum: "onaylandi", 
          is_fiks: addIsFiks
        }
      ])
      .select()
      .single();

    if (error) {
      alert("Rezervasyon elden eklenirken hata oluştu: " + error.message);
      return;
    }

    if (data) {
      setKaporaStates(prev => {
        const guncel = { ...prev, [data.id]: true };
        localStorage.setItem("sahapro_kapora_states", JSON.stringify(guncel));
        return guncel;
      });
    }

    setAddKaptanAdi(""); setAddTelefon(""); setAddIsFiks(false);
    setIsIlanModalOpen(false);
    tumVerileriGetir();
  };

  const profilGuncelle = async (e) => {
    e.preventDefault();
    if (!sahaId) return;
    setUpdateSuccess(false);

    const { error } = await supabase
      .from("sahalar")
      .update({
        saha_adi: pSahaAdi,
        saatlik_ucret: Number(pSaatlikUcret),
        kapora_miktari: Number(pKaporaMiktari),
        iletisim_no: pIletisimNo
      })
      .eq("id", sahaId);

    if (error) {
      alert("Profil güncellenirken hata oluştu: " + error.message);
      return;
    }

    setUpdateSuccess(true);
    tumVerileriGetir();
    setTimeout(() => setUpdateSuccess(false), 3000); 
  };

  const sifreGuncelle = async (e) => {
    e.preventDefault();
    if (!sahaId || !yeniSifre.trim()) return;
    setSifreUpdateSuccess(false);
    setSifreUpdateError("");

    const { error } = await supabase
      .from("saha_yoneticileri")
      .update({ sifre: yeniSifre })
      .eq("saha_id", sahaId);

    if (error) {
      setSifreUpdateError("Şifre güncellenirken hata oluştu: " + error.message);
      return;
    }

    setSifreUpdateSuccess(true);
    setYeniSifre("");
    setTimeout(() => setSifreUpdateSuccess(false), 3000);
  };

  const durumGuncelle = async (rezId, yeniDurum) => {
    await supabase.from("rezervasyonlar").update({ durum: yeniDurum }).eq("id", rezId);
    tumVerileriGetir();
    setIsDetailModalOpen(false);
  };

  const toggleKapora = (rezId) => {
    setKaporaStates(prev => {
      const guncel = { ...prev, [rezId]: !prev[rezId] };
      localStorage.setItem("sahapro_kapora_states", JSON.stringify(guncel));
      return guncel;
    });
  };

  const whatsappMesajiGonder = (rez) => {
    let temizTelefon = rez.musteri_telefon.replace(/\s+/g, '');
    if (temizTelefon.startsWith('0')) temizTelefon = '90' + temizTelefon.substring(1);
    const mesaj = `Selam Kaptan ${rez.musteri_adi}! ${sahaBilgi?.saha_adi || "Halı Saha"} onaylandı! ⚽`;
    window.open(`https://web.whatsapp.com/send?phone=${temizTelefon}&text=${encodeURIComponent(mesaj)}`, "_blank");
  };

  const dinamikFiyat = sahaBilgi?.saatlik_ucret || 0; 
  const dinamikKapora = sahaBilgi?.kapora_miktari || 0;

  const analizOnayli = tumRezervasyonlar.filter(r => r.durum === "onaylandi");
  
  const toplamGirenCiro = analizOnayli.length * dinamikFiyat;
  const kaporaNakitGirdisi = analizOnayli.filter(r => kaporaStates[r.id]).length * dinamikKapora;
  const sahaTeslimKalanBakiye = toplamGirenCiro - kaporaNakitGirdisi;

  const bugununOnayliMaclari = tumRezervasyonlar.filter(r => r.durum === "onaylandi" && r.tarih === bugun);
  const bugunGarantiCiro = bugununOnayliMaclari.length * dinamikFiyat;
  const bugunToplananKapora = bugununOnayliMaclari.filter(r => kaporaStates[r.id]).length * dinamikKapora;

  const bugunZaman = new Date(bugun).getTime();
  const birHaftaSonraZaman = bugunZaman + (7 * 24 * 60 * 60 * 1000);
  const gelecekHaftaMaclari = analizOnayli.filter(r => {
    const rezZaman = new Date(r.tarih).getTime();
    return rezZaman > bugunZaman && rezZaman <= birHaftaSonraZaman;
  });
  const gelecekHaftaTahminiCiro = gelecekHaftaMaclari.length * dinamikFiyat;

  const toplamSeansLimiti = saatSablonu.length; 
  const dolulukOraniGenel = toplamSeansLimiti > 0 ? Math.round((bugununOnayliMaclari.length / toplamSeansLimiti) * 100) : 0;
  const atilKapasiteOrani = 100 - dolulukOraniGenel;

  // --- 🚀 AYLIK MAÇ SAATİ VE CİRO HESAPLAMA MOTORU 🚀 ---
  const aylikVerileriHesapla = () => {
    const aylarIsim = [
      "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", 
      "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"
    ];
    const gruplar = {};

    analizOnayli.forEach(r => {
      if (!r.tarih) return;
      const d = new Date(r.tarih);
      const yil = d.getFullYear();
      const ayIndex = d.getMonth();
      const anahtar = `${yil}-${ayIndex}`;

      if (!gruplar[anahtar]) {
        gruplar[anahtar] = {
          ayIsmi: `${aylarIsim[ayIndex]} ${yil}`,
          macSaati: 0,
          ciro: 0,
          yil,
          ayIndex
        };
      }
      gruplar[anahtar].macSaati += 1;
      gruplar[anahtar].ciro += dinamikFiyat;
    });

    return Object.values(gruplar).sort((a, b) => {
      if (b.yil !== a.yil) return b.yil - a.yil;
      return b.ayIndex - a.ayIndex;
    });
  };

  const aylikIstatistikler = aylikVerileriHesapla();

  const hucreyeTikla = (rezervasyon, tTarih = "", tSaat = "") => {
    if (rezervasyon) {
      setSeciliRezervasyon(rezervasyon);
      setIsDetailModalOpen(true);
    } else {
      setAddTarih(tTarih);
      setAddSaat(tSaat);
      setIsIlanModalOpen(true);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 font-sans antialiased flex flex-col justify-between">
      
      {/* HEADER */}
      <header className="bg-slate-900 text-white px-6 py-4 flex justify-between items-center sticky top-0 z-45 shadow-md">
        <div>
          <h1 className="text-lg font-black tracking-tight">HalısahaPro</h1>
          <p className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider">
            {sahaBilgi ? `🏟️ ${sahaBilgi.saha_adi}` : "Yönetim Paneli"}
          </p>
        </div>
        
        {isLoggedIn && (
          <div className="flex bg-slate-800 p-1 rounded-xl border border-slate-700/60">
            <button onClick={() => setAktifSekme("rezervasyon")} className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${aktifSekme === "rezervasyon" ? "bg-slate-900 text-white shadow-sm" : "text-slate-400 hover:text-white"}`}>📅 2 Haftalık Grid</button>
            <button onClick={() => setAktifSekme("analiz")} className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${aktifSekme === "analiz" ? "bg-slate-900 text-white shadow-sm" : "text-slate-400 hover:text-white"}`}>📊 Finans & AI Analiz</button>
            <button onClick={() => setAktifSekme("ilanlar")} className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${aktifSekme === "ilanlar" ? "bg-slate-900 text-white shadow-sm" : "text-slate-400 hover:text-white"}`}>📣 Transfer İlanları</button>
            <button onClick={() => setAktifSekme("profil")} className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${aktifSekme === "profil" ? "bg-slate-900 text-white shadow-sm" : "text-slate-400 hover:text-white"}`}>⚙️ Tesis Profili</button>
          </div>
        )}

        <div>
          {isLoggedIn ? (
            <button onClick={handleLogout} className="text-[11px] font-bold bg-rose-600/20 text-rose-400 px-3 py-1.5 rounded-lg">Çıkış Yap</button>
          ) : (
            <button onClick={() => setShowLoginModal(true)} className="bg-emerald-600 text-xs font-bold px-4 py-2 rounded-xl">Giriş</button>
          )}
        </div>
      </header>

      {/* ANA PANEL ALANI */}
      <main className="flex-grow p-4 sm:p-6 max-w-7xl mx-auto w-full">
        {isLoggedIn ? (
          /* --- 🚀 DOĞRU SEKMELERİ GÖSTEREN DİNAMİK ALAN 🚀 --- */
          aktifSekme === "rezervasyon" ? (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200/60 text-left"><span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Bugünün Onaylı Cirosu</span><span className="block text-xl font-extrabold text-slate-900 mt-1">{bugunGarantiCiro} TL</span></div>
                <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200/60 text-left"><span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Toplam Aktif Rezervasyon</span><span className="block text-xl font-extrabold text-indigo-600 mt-1">{tumRezervasyonlar.filter(r => r.durum === "onaylandi" || r.durum === "bekliyor").length} Seans</span></div>
                <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-200/60 text-left"><span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Bugün Alınan Kaporalar</span><span className="block text-xl font-extrabold text-emerald-600 mt-1">{bugunToplananKapora} TL</span></div>
              </div>

              <div className="bg-white rounded-2xl shadow-md border border-slate-200/60 overflow-hidden">
                <div className="p-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
                  <h2 className="text-sm font-black text-slate-900">🗓️ 14 Günlük Rezervasyon Tablosu</h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[1200px]">
                    <thead>
                      <tr className="bg-slate-50/70 text-[10px] font-black text-slate-500 border-b border-slate-200">
                        <th className="p-3 sticky left-0 bg-slate-50 border-r border-slate-200 w-28">Seans Saati</th>
                        {takvimGunler.map((gun) => (
                          <th key={gun.isoTarih} className="p-3 text-center border-r border-slate-200 min-w-[90px]">
                            <span className="block text-slate-900 font-black">{gun.gunAdi}</span>
                            <span className="block text-[9px] text-slate-400 font-medium mt-0.5">{gun.formatliTarih}</span>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {saatSablonu.map((saat) => (
                        <tr key={saat} className="hover:bg-slate-50/40">
                          <td className="p-3 sticky left-0 bg-white font-extrabold text-xs text-slate-900 border-r border-slate-200 shadow-sm">{saat}</td>
                          {takvimGunler.map((gun) => {
                            const rez = tumRezervasyonlar.find(r => r.saat_slotu === saat && r.tarih === gun.isoTarih && r.durum !== "iptal" && r.durum !== "reddedildi");
                            const fiksRez = tumRezervasyonlar.find(r => r.saat_slotu === saat && r.is_fiks && r.durum === "onaylandi" && new Date(r.tarih).getDay() === new Date(gun.isoTarih).getDay());
                            const aktifRez = rez || fiksRez;

                            let hucreStili = "bg-slate-50/30 text-slate-300 border-r border-slate-200 cursor-pointer text-center py-2 px-1 text-[10px] hover:bg-slate-100 font-bold";
                            let hucreIcerik = "-";

                            if (aktifRez) {
                              if (aktifRez.is_fiks) { hucreStili = "bg-indigo-50 text-indigo-700 font-black border-r cursor-pointer text-center py-2 px-1 text-[11px] hover:bg-indigo-100 shadow-xs"; hucreIcerik = `🔒 ${aktifRez.musteri_adi}`; }
                              else if (aktifRez.durum === "onaylandi") { hucreStili = "bg-emerald-50 text-emerald-800 font-black border-r cursor-pointer text-center py-2 px-1 text-[11px] hover:bg-emerald-100 shadow-xs"; hucreIcerik = `⚽ ${aktifRez.musteri_adi}`; }
                              else if (aktifRez.durum === "bekliyor") { hucreStili = "bg-amber-50 text-amber-700 font-black border-r cursor-pointer text-center py-2 px-1 text-[11px] hover:bg-amber-100 animate-pulse border-dashed"; hucreIcerik = `⏳ ${aktifRez.musteri_adi}`; }
                            }

                            return <td key={gun.isoTarih} className={hucreStili} onClick={() => hucreyeTikla(aktifRez, gun.isoTarih, saat)}>{hucreIcerik}</td>;
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : aktifSekme === "analiz" ? (
            /* ANALİZ PANELI ARTIK BURADA GÖRÜNECEK */
            <div className="space-y-6 animate-in fade-in duration-200 text-left">
              <div className="bg-gradient-to-br from-slate-900 to-indigo-950 text-white rounded-3xl p-6 shadow-xl border border-indigo-900 flex flex-col md:flex-row gap-6 items-center">
                <div className="text-4xl bg-slate-800/80 p-4 rounded-2xl border border-slate-700">🤖</div>
                <div className="space-y-3 flex-1">
                  <div>
                    <span className="text-[9px] bg-indigo-500 text-white font-black uppercase tracking-widest px-2.5 py-1 rounded-md">HalısahaPro AI</span>
                    <h2 className="text-lg font-black text-indigo-300">Yapay Zekâ Stratejik Tesis Raporu</h2>
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 pt-1">
                    {aiTavsiyeler.map((tav) => (
                      <div key={tav.id} className="bg-slate-800/40 border border-slate-700/50 p-3.5 rounded-2xl">
                        <span className="font-black text-xs text-white block">{tav.baslik}</span>
                        <p className="text-[11px] text-slate-300 leading-relaxed font-medium mt-1" dangerouslySetInnerHTML={{ __html: tav.mesaj }}></p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* FİNANSAL KARTLAR */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-slate-200/70">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Kazanılan Net Ciro</span>
                  <span className="text-2xl font-black text-emerald-600 block mt-1">{toplamGirenCiro} TL</span>
                  <div className="mt-3 pt-3 border-t border-slate-100 space-y-1.5 text-[11px]">
                    <div className="flex justify-between text-slate-500"><span>💳 Alınan Kapora:</span><span className="font-bold text-slate-700">+{kaporaNakitGirdisi} TL</span></div>
                    <div className="flex justify-between text-slate-500"><span>⚽ Sahada Alınacak:</span><span className="font-bold text-slate-600">{sahaTeslimKalanBakiye} TL</span></div>
                  </div>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-200/70 bg-gradient-to-br from-indigo-50/40 to-white">
                  <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-wider block">🔮 Gelecek Haftanın Tahmini Cirosu</span>
                  <span className="text-2xl font-black text-indigo-600 block mt-1">{gelecekHaftaTahminiCiro} TL</span>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-200/70 bg-gradient-to-br from-amber-50/30 to-white">
                  <span className="text-[10px] font-bold text-amber-600 uppercase tracking-wider block">🔋 Atıl Kapasite Oranı</span>
                  <span className="text-2xl font-black text-amber-600 block mt-1">%{atilKapasiteOrani}</span>
                </div>
              </div>

              {/* AYLIK VERİLER VE ANALİZ TABLOSU */}
              <div className="bg-white rounded-3xl border border-slate-200/60 shadow-md p-6">
                <div className="border-b border-slate-100 pb-3 mb-4">
                  <h3 className="text-base font-black text-slate-900">📈 Geçmiş Dönem Aylık Analizi</h3>
                  <p className="text-xs text-slate-400 mt-1 font-medium">Aylara göre toplam oynanan maç saati ve elde edilen toplam gelir verileri.</p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 text-[10px] font-black text-slate-500 border-b border-slate-200 uppercase tracking-widest">
                        <th className="p-3">Dönem / Ay</th>
                        <th className="p-3">Toplam Oynanan Maç Saati</th>
                        <th className="p-3">Toplam Gelir (Ciro)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs font-bold text-slate-700">
                      {aylikIstatistikler.length > 0 ? (
                        aylikIstatistikler.map((ist) => (
                          <tr key={ist.ayIsmi} className="hover:bg-slate-50/50">
                            <td className="p-3 font-black text-slate-900">🗓️ {ist.ayIsmi}</td>
                            <td className="p-3 text-slate-600">{ist.macSaati} Saat Seans</td>
                            <td className="p-3 text-emerald-600 font-extrabold">+{ist.ciro} TL</td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan="3" className="text-center py-8 text-slate-400 font-semibold text-xs">
                            Henüz geçmiş aylara ait oynanmış maç kaydı bulunamadı kanka.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : aktifSekme === "ilanlar" ? (
            /* TRANSFER İLANLARI PANELI */
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-in fade-in duration-200 text-left">
              {/* İLAN EKLEME */}
              <div className="bg-white rounded-3xl p-6 border border-slate-200/60 shadow-md space-y-4 h-fit">
                <div>
                  <h2 className="text-base font-black text-slate-900">📣 Yeni İlan Oluştur</h2>
                  <p className="text-xs text-slate-400 mt-1 font-medium">Eksik kadrosu olan veya oyuncu arayan kaptanlar için tahtaya ilan çak kanka.</p>
                </div>

                {ilanEklemeMesaji && (
                  <div className={`p-3 text-xs text-center font-bold rounded-xl border ${ilanEklemeMesaji.startsWith("⚠️") ? "bg-rose-50 text-rose-600 border-rose-200" : "bg-emerald-50 text-emerald-700 border-emerald-200"}`}>
                    {ilanEklemeMesaji}
                  </div>
                )}

                <form onSubmit={transferIlanEkle} className="space-y-4">
                  <div className="space-y-1">
                    <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest">Kaptan Adı</label>
                    <input required type="text" placeholder="Örn: Yusuf Kaptan" value={yeniIlanKaptan} onChange={(e) => setYeniIlanKaptan(e.target.value)} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold focus:outline-none" />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest">İletişim Telefon No</label>
                    <input type="text" placeholder="Örn: 0555..." value={yeniIlanTel} onChange={(e) => setYeniIlanTel(e.target.value)} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold focus:outline-none" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest">Aranan Pozisyon</label>
                      <select value={yeniIlanPozisyon} onChange={(e) => setYeniIlanPozisyon(e.target.value)} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-bold focus:outline-none">
                        <option value="Herhangi">Herhangi</option>
                        <option value="Kaleci">Kaleci</option>
                        <option value="Defans">Defans</option>
                        <option value="Orta Saha">Orta Saha</option>
                        <option value="Forvet">Forvet</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest">Maç Saati</label>
                      <select value={yeniIlanSaat} onChange={(e) => setYeniIlanSaat(e.target.value)} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-bold focus:outline-none">
                        {saatSablonu.map((s) => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest">Maç Tarihi</label>
                    <input required type="date" value={yeniIlanTarih} min={bugun} onChange={(e) => setYeniIlanTarih(e.target.value)} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-bold focus:outline-none" />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest">İlan Açıklaması</label>
                    <textarea rows="2" placeholder="Örn: 1 kişi eksiğiz acil adam lazım" value={yeniIlanAciklama} onChange={(e) => setYeniIlanAciklama(e.target.value)} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold focus:outline-none resize-none" />
                  </div>
                  <button type="submit" className="w-full p-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-2xl text-sm shadow-md transition duration-150">
                    📢 İlanı Yayına Al
                  </button>
                </form>
              </div>

              {/* AKTİF TRANSFER TAHTASI */}
              <div className="md:col-span-2 bg-white rounded-3xl p-6 border border-slate-200/60 shadow-md">
                <div className="border-b border-slate-100 pb-3 flex justify-between items-center">
                  <div>
                    <h2 className="text-base font-black text-slate-900">🏃‍♂️ Transfer Panosu ({transferIlanlari.length} İlan)</h2>
                    <p className="text-xs text-slate-400 mt-1 font-medium">Sadece maçı geçmemiş güncel ve gelecek maç ilanları otomatik listelenir kanka.</p>
                  </div>
                </div>

                <div className="divide-y divide-slate-100 mt-3 max-h-[500px] overflow-y-auto pr-2">
                  {transferIlanlari.length > 0 ? (
                    transferIlanlari.map((ilan) => (
                      <div key={ilan.id} className="py-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-black text-slate-900">👤 {ilan.kaptan_adi}</span>
                            <span className="text-[10px] font-black bg-emerald-50 text-emerald-700 px-2.5 py-0.5 rounded-full border border-emerald-200/50 uppercase tracking-wider">{ilan.pozisyon}</span>
                          </div>
                          <div className="text-[11px] text-slate-500 font-bold flex items-center gap-2">
                            <span>📅 {ilan.ilan_tarihi}</span>
                            <span>⏱️ {ilan.saat_slotu}</span>
                            <span>📞 {ilan.telefon_no}</span>
                          </div>
                          {ilan.aciklama && <p className="text-xs text-slate-400 italic">" {ilan.aciklama} "</p>}
                        </div>
                        <button onClick={() => transferIlanSil(ilan.id)} className="text-xs font-black bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 px-3.5 py-2 rounded-xl transition">
                          İlanı Kaldır
                        </button>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-12 text-slate-400 font-bold text-xs">
                      🛌 Şu an aktif veya bekleyen bir transfer ilanı yok kanka.
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            /* PROFiL AYARLARI */
            <div className="max-w-md mx-auto space-y-6 animate-in fade-in duration-200">
              <div className="bg-white rounded-3xl shadow-md border border-slate-200/60 p-6 space-y-6">
                <h2 className="text-base font-black text-slate-900 text-left">🏟️ Tesis Ayarları</h2>
                {updateSuccess && <div className="p-3 bg-emerald-50 text-emerald-700 text-xs text-center font-bold rounded-xl border border-emerald-200">🎉 Tesis profili güncellendi!</div>}
                <form onSubmit={profilGuncelle} className="space-y-4">
                  <div className="space-y-1 text-left">
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">Halı Saha Adı</label>
                    <input required type="text" value={pSahaAdi} onChange={(e) => setPSahaAdi(e.target.value)} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1 text-left">
                      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">Seans Ücreti</label>
                      <input required type="number" value={pSaatlikUcret} onChange={(e) => setPSaatlikUcret(e.target.value)} className="w-full p-3 bg-slate-50 border border-slate-200 text-sm" />
                    </div>
                    <div className="space-y-1 text-left">
                      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">Kapora Tutarı</label>
                      <input required type="number" value={pKaporaMiktari} onChange={(e) => setPKaporaMiktari(e.target.value)} className="w-full p-3 bg-slate-50 border border-slate-200 text-sm" />
                    </div>
                  </div>
                  <div className="space-y-1 text-left">
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">WhatsApp No</label>
                    <input required type="text" value={pIletisimNo} onChange={(e) => setPIletisimNo(e.target.value)} className="w-full p-3 bg-slate-50 border border-slate-200 text-sm" />
                  </div>
                  <button type="submit" className="w-full p-4 bg-emerald-600 text-white text-sm font-black rounded-2xl shadow-lg">Profile Kaydet</button>
                </form>
              </div>

              <div className="bg-white rounded-3xl shadow-md border border-slate-200/60 p-6 space-y-6">
                <h2 className="text-base font-black text-slate-900 text-left">🔐 Şifre Güncelle</h2>
                {sifreUpdateSuccess && <div className="p-3 bg-emerald-50 text-emerald-700 text-xs text-center font-bold rounded-xl">🔑 Şifre başarıyla değiştirildi!</div>}
                <form onSubmit={sifreGuncelle} className="space-y-4">
                  <div className="space-y-1 text-left">
                    <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">Yeni Şifre</label>
                    <input required type="password" placeholder="Yeni şifre girin" value={yeniSifre} onChange={(e) => setYeniSifre(e.target.value)} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm" />
                  </div>
                  <button type="submit" className="w-full p-4 bg-slate-900 text-white text-sm font-black rounded-2xl shadow-lg">Şifreyi Güncelle</button>
                </form>
              </div>
            </div>
          )
        ) : null}
      </main>

      {/* REZERVASYON DETAY MODALİ */}
      {isDetailModalOpen && seciliRezervasyon && (
        <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white w-full max-w-md rounded-3xl p-6 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex justify-between items-start mb-5">
              <h3 className="text-lg font-black text-slate-950">🏟️ Maç Detayları</h3>
              <button onClick={() => setIsDetailModalOpen(false)} className="text-slate-400 hover:text-slate-600 text-sm font-bold bg-slate-100 w-7 h-7 rounded-full flex items-center justify-center">✕</button>
            </div>
            <div className="space-y-4">
              <div className="bg-slate-50 rounded-2xl p-4 grid grid-cols-2 gap-3 text-xs text-left">
                <div><span className="text-slate-400 font-bold block">Kaptan:</span><strong className="text-slate-900 text-sm">{seciliRezervasyon.musteri_adi}</strong></div>
                <div><span className="text-slate-400 font-bold block">Telefon:</span><strong className="text-slate-900">{seciliRezervasyon.musteri_telefon}</strong></div>
                <div className="mt-2"><span className="text-slate-400 font-bold block">Tarih:</span><strong className="text-slate-900">{seciliRezervasyon.tarih}</strong></div>
                <div className="mt-2"><span className="text-slate-400 font-bold block">Seans Saati:</span><strong className="text-emerald-600 font-extrabold">{seciliRezervasyon.saat_slotu}</strong></div>
              </div>
              <div className="flex justify-between items-center bg-slate-50 p-4 rounded-2xl">
                <span className="text-xs font-bold text-slate-500">💵 Kapora Alındı Durumu:</span>
                <button onClick={() => toggleKapora(seciliRezervasyon.id)} className={`text-xs font-black px-4 py-2 rounded-xl border border-emerald-200 transition ${kaporaStates[seciliRezervasyon.id] ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-600"}`}>{kaporaStates[seciliRezervasyon.id] ? "🟢 Kapora Alındı" : "🔴 Kapora Eksik"}</button>
              </div>
              <div className="flex gap-2 pt-2">
                <button onClick={() => whatsappMesajiGonder(seciliRezervasyon)} className="flex-1 py-3 bg-white text-slate-700 border border-slate-200 rounded-2xl text-xs font-bold">💬 WhatsApp</button>
                {seciliRezervasyon.durum === "bekliyor" ? (
                  <>
                    <button onClick={() => durumGuncelle(seciliRezervasyon.id, "reddedildi")} className="py-3 px-5 bg-rose-50 text-rose-600 border-rose-200 rounded-2xl text-xs font-bold">Reddet</button>
                    <button onClick={() => durumGuncelle(seciliRezervasyon.id, "onaylandi")} className="py-3 px-6 bg-slate-900 text-white rounded-2xl text-xs font-bold">Onayla</button>
                  </>
                ) : (
                  <button onClick={() => durumGuncelle(seciliRezervasyon.id, "iptal")} className="flex-1 py-3 bg-rose-600 text-white rounded-2xl text-xs font-black">Maçı İptal Et</button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ELDEN REZERVASYON MODAL FORMU */}
      {isAddModalOpen && (
        <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white w-full max-w-sm rounded-3xl p-6 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-md font-black text-slate-900">Elden Rezervasyon Girişi 📝</h3>
                <p className="text-[11px] text-slate-400 font-semibold mt-0.5">Tarih: {addTarih} | Saat: {addSaat}</p>
              </div>
              <button onClick={() => setIsIlanModalOpen(false)} className="text-slate-400 hover:text-slate-600 text-sm font-bold bg-slate-100 w-7 h-7 rounded-full flex items-center justify-center">✕</button>
            </div>
            <form onSubmit={eldenRezervasyonKaydet} className="space-y-4">
              <div className="space-y-1 text-left">
                <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest">Kaptan Adı Soyadı</label>
                <input required type="text" placeholder="Örn: Hasan Elden" value={addKaptanAdi} onChange={(e) => setAddKaptanAdi(e.target.value)} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold focus:outline-none" />
              </div>
              <div className="space-y-1 text-left">
                <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest">Telefon Numarası</label>
                <input type="tel" placeholder="Örn: 0555 555 55 55" value={addTelefon} onChange={(e) => setAddTelefon(e.target.value)} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold focus:outline-none" />
              </div>
              <div className="flex items-center gap-2 bg-slate-50 p-3 rounded-2xl">
                <input type="checkbox" id="addIsFiks" checked={addIsFiks} onChange={(e) => setAddIsFiks(e.target.checked)} className="w-4 h-4 text-emerald-600" />
                <label htmlFor="addIsFiks" className="text-xs font-bold text-slate-700 select-none cursor-pointer">🔒 Haftalık Fiks Abonelik Olarak Çak</label>
              </div>
              <button type="submit" className="w-full p-3.5 bg-emerald-600 text-white rounded-2xl text-sm font-black shadow-lg">Rezervasyonu Çak 🚀</button>
            </form>
          </div>
        </div>
      )}

      {/* GİRİŞ MODAL FORMU */}
      {showLoginModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white w-full max-w-sm rounded-3xl p-6 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-200">
            <h3 className="text-md font-extrabold text-slate-900 mb-4">HalısahaPro Yönetici Girişi 🏆</h3>
            <form onSubmit={handleLogin} className="space-y-4">
              {authError && <div className="p-2.5 bg-rose-50 text-rose-600 text-xs text-center rounded-xl font-semibold">{authError}</div>}
              <input required type="text" placeholder="Kullanıcı Adı" value={username} onChange={(e) => setUsername(e.target.value)} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold" />
              <input required type="password" placeholder="Şifre" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold" />
              <button type="submit" className="w-full p-3.5 bg-slate-900 text-white rounded-2xl text-sm font-black transition duration-200">Maça Başla 🚀</button>
            </form>
          </div>
        </div>
      )}

      <footer className="bg-slate-900 text-slate-400 py-6 text-center text-xs border-t border-slate-800 mt-12">
        <p>© 2026 HalısahaPro Stadyum ve Spor Otomasyonu Ağı. Tüm hakları saklıdır.</p>
      </footer>
    </div>
  );
}