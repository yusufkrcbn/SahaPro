"use client";
import { useState, use, useEffect, useCallback } from "react";
import { createClient } from "@supabase/supabase-js";

// SUPABASE BAĞLANTISI
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseAnonKey);

export default function SahaRezervasyonPage({ params }) {
  const resolvedParams = use(params);
  const slug = resolvedParams?.slug;

  const saatSablonu = [
    "16:00 - 17:00", "17:00 - 18:00", "18:00 - 19:00", 
    "19:00 - 20:00", "20:00 - 21:00", "21:00 - 22:00", 
    "22:00 - 23:00", "23:00 - 00:00", "00:00 - 01:00",
    "01:00 - 02:00", "02:00 - 03:00"
  ];

  const ikiHaftayiUret = () => {
    const secenekler = [];
    const gunAdlari = ["Paz", "Pzt", "Sal", "Çar", "Per", "Cum", "Cmt"];
    for (let i = 0; i < 14; i++) {
      const d = new Date();
      d.setDate(d.getDate() + i);
      const isoTarih = d.toISOString().split('T')[0]; 
      let adi = gunAdlari[d.getDay()];
      if (i === 0) {
        adi = "Bugün";
      } else if (i === 1) {
        adi = "Yarın";
      } else if (i >= 7) {
        adi = `¹ ${adi}`;
      }
      const text = d.toLocaleDateString("tr-TR", { day: "2-digit", month: "short" });
      secenekler.push({ id: `g-${i}`, adi, text: text, isoTarih });
    }
    return secenekler;
  };

  const gunler = ikiHaftayiUret();

  // State Yönetimleri
  const [saha, setSaha] = useState(null);
  const [loading, setLoading] = useState(true);
  const [slots, setSlots] = useState([]);
  const [seciliTarih, setSeciliTarih] = useState(gunler[0].isoTarih);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [aktifTab, setAktifTab] = useState("rezervasyon"); // "rezervasyon" veya "transfer"

  // --- TRANSFER PANOSU STATE YÖNETİMLERİ ---
  const [ilanlar, setIlanlar] = useState([]);
  const [isIlanModalOpen, setIsIlanModalOpen] = useState(false);
  const [yeniKaptan, setYeniKaptan] = useState("");
  const [yeniPozisyon, setYeniPozisyon] = useState("Herhangi");
  const [yeniSaat, setYeniSaat] = useState("");
  const [yeniAciklama, setYeniAciklama] = useState("");
  const [yeniTel, setYeniTel] = useState("");

  const bugun = new Date().toISOString().split("T")[0];

  const ilanlariGetir = useCallback(async (sahaId) => {
    const { data, error } = await supabase
      .from("transfer_ilanlari")
      .select("*")
      .eq("saha_id", sahaId)
      .gte("ilan_tarihi", bugun);

    if (!error && data) {
      const suAnkiSaat = new Date().toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
      
      const tazeIlanlar = data.filter(ilan => {
        if (ilan.ilan_tarihi === bugun && ilan.saat_slotu) {
          const baslangicSaati = ilan.saat_slotu.split(" - ")[0];
          return baslangicSaati > suAnkiSaat;
        }
        return true;
      });

      setIlanlar(tazeIlanlar);
    }
  }, [bugun]);

  const verileriGetir = useCallback(async () => {
    if (!slug) return;
    setLoading(true);

    const { data: sahaData, error: sahaError } = await supabase
      .from("sahalar")
      .select("*")
      .eq("slug", slug)
      .single();

    if (sahaError || !sahaData) {
      setSaha(null);
      setLoading(false);
      return;
    }
    setSaha(sahaData);

    ilanlariGetir(sahaData.id);

    const { data: rezData, error: rezError } = await supabase
      .from("rezervasyonlar")
      .select("saat_slotu, durum, is_fiks, tarih")
      .eq("saha_id", sahaData.id);

    if (rezError) {
      console.error(rezError);
      setLoading(false);
      return;
    }

    const seciliTarihObj = new Date(seciliTarih);
    const seciliGunIndex = seciliTarihObj.getDay();

    const durumHaritasi = {};
    const fiksHaritasi = {};
    
    (rezData || []).forEach(r => {
      if (r.durum === "iptal" || r.durum === "reddedildi") return;

      if (r.tarih === seciliTarih) {
        durumHaritasi[r.saat_slotu] = r.durum;
        fiksHaritasi[r.saat_slotu] = r.is_fiks;
      }
      
      if (r.is_fiks && r.durum === "onaylandi") {
        const fiksTarihObj = new Date(r.tarih);
        if (fiksTarihObj.getDay() === seciliGunIndex) {
          durumHaritasi[r.saat_slotu] = "onaylandi";
          fiksHaritasi[r.saat_slotu] = true;
        }
      }
    });

    const guncelSlotlar = saatSablonu.map((saat, index) => {
      const durum = durumHaritasi[saat];
      const isFiks = fiksHaritasi[saat] || false;
      const isAvailable = !durum;

      return {
        id: index,
        time: saat,
        status: isAvailable ? "bos" : (isFiks ? "fiks" : durum), 
        available: isAvailable,
        fiyat: `${sahaData.saatlik_ucret || 1200} TL`,
        kapora: `${sahaData.kapora_miktari || 400} TL`
      };
    });

    setSlots(guncelSlotlar);
    setLoading(false);
  }, [slug, seciliTarih, ilanlariGetir]);

  useEffect(() => { verileriGetir(); }, [verileriGetir]);

  const handleSlotSelect = (slot) => {
    if (slot.available) {
      setSelectedSlot(slot);
      setIsModalOpen(true);
    }
  };

  const handlePhoneChange = (e, setTarget) => {
    const input = e.target.value.replace(/\D/g, ""); 
    let formatted = "";
    if (input.length > 0) {
      if (input.startsWith("0")) {
        if (input.length <= 4) formatted = input;
        else if (input.length <= 7) formatted = `${input.slice(0, 4)} ${input.slice(4)}`;
        else if (input.length <= 9) formatted = `${input.slice(0, 4)} ${input.slice(4, 7)} ${input.slice(7)}`;
        else formatted = `${input.slice(0, 4)} ${input.slice(4, 7)} ${input.slice(7, 9)} ${input.slice(9, 11)}`;
      } else {
        if (input.length <= 3) formatted = input;
        else if (input.length <= 6) formatted = `${input.slice(0, 3)} ${input.slice(3)}`;
        else if (input.length <= 8) formatted = `${input.slice(0, 3)} ${input.slice(3, 6)} ${input.slice(6)}`;
        else formatted = `${input.slice(0, 3)} ${input.slice(3, 6)} ${input.slice(6, 8)} ${input.slice(8, 10)}`;
      }
    }
    setTarget(formatted);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!saha || !selectedSlot) return;

    const rakamUzunlugu = customerPhone.replace(/\D/g, "").length;
    if (rakamUzunlugu !== 10 && rakamUzunlugu !== 11) {
      alert("Lütfen telefon numaranızı eksiksiz giriniz.");
      return;
    }

    const { error } = await supabase
      .from("rezervasyonlar")
      .insert([
        {
          saha_id: saha.id,
          musteri_adi: customerName,
          musteri_telefon: customerPhone,
          tarih: seciliTarih,
          saat_slotu: selectedSlot.time,
          durum: "bekliyor",
          is_fiks: false
        }
      ]);

    if (error) {
      alert("Eyvah! Bir şeyler ters gitti: " + error.message);
      return;
    }

    alert(`Yer kapıldı kaptan! Maç onaya gönderildi. 🔥\n\nSeansını güvenceye almak ve kilitli kalmasını sağlamak için ${selectedSlot.kapora} kapora ödemesiyle ilgili işletme seninle WhatsApp üzerinden iletişime geçecektir.`);
    verileriGetir();
    setIsModalOpen(false);
    setCustomerName("");
    setCustomerPhone("");
    setSelectedSlot(null);
  };

  const handleIlanSubmit = async (e) => {
    e.preventDefault();
    if (!saha) return;

    const { error } = await supabase
      .from("transfer_ilanlari")
      .insert([
        {
          saha_id: saha.id,
          kaptan_adi: yeniKaptan,
          pozisyon: yeniPozisyon,
          saat_slotu: yeniSaat,
          ilan_tarihi: bugun,
          aciklama: yeniAciklama,
          telefon_no: yeniTel
        }
      ]);

    if (error) {
      alert("İlan eklenirken bir sorun oluştu: " + error.message);
      return;
    }

    ilanlariGetir(saha.id);
    setIsIlanModalOpen(false);
    setYeniKaptan(""); setYeniSaat(""); setYeniAciklama(""); setYeniTel("");
  };

  const transferWhatsAppKöprüsü = (ilan) => {
    const telefonVerisi = ilan?.telefon_no || ilan?.telefon || "";
    let temizTelefon = telefonVerisi.replace(/\s+/g, '');
    
    if (temizTelefon.startsWith('0')) {
      temizTelefon = '90' + temizTelefon.substring(1);
    }

    const kaptanIsmi = ilan?.kaptan_adi || ilan?.kaptan || "Kaptan";
    const saatBilgisi = ilan?.saat_slotu || ilan?.mac_saati || "Maç";

    const mesaj = `Selam Kaptan ${kaptanIsmi}! Transfer Tahtası'ndaki ilanını gördüm. ${saatBilgisi} saatindeki maçınızda ${ilan.pozisyon || "Oyuncu"} eksikliğini doldurmak için kadroya katılabilirim. Yer var mı? 🏃‍♂️⚽`;
    window.open(`https://web.whatsapp.com/send?phone=${temizTelefon}&text=${encodeURIComponent(mesaj)}`, "_blank");
  };

  // 🚀 DÜZELTME: String dönüşümünü güvenle yapan, hata vermeyen fonksiyon 🚀
  const whatsappFormatliNumara = (num) => {
    if (!num) return "905555555555";
    let temiz = String(num).replace(/\D/g, "");
    if (temiz.startsWith("0")) temiz = "90" + temiz.substring(1);
    return temiz;
  };

  if (loading && !saha) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-white text-emerald-600 font-sans">
        <div className="text-4xl animate-bounce">⚽</div>
        <span className="animate-pulse font-extrabold text-sm tracking-widest uppercase mt-4">Saha Çimleri Biçiliyor...</span>
      </div>
    );
  }

  if (!saha) return <div className="min-h-screen flex items-center justify-center bg-white text-rose-600 font-sans font-black text-lg">Saha bulunamadı. Başka bir sahaya pas atalım!</div>;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans antialiased flex flex-col justify-between scroll-smooth">
      
      {/* TRADITIONAL PROFESSIONAL HEADER */}
      <nav className="bg-emerald-950 text-white sticky top-0 z-40 shadow-lg border-b border-emerald-900/40">
        <div className="max-w-5xl mx-auto px-4 h-20 flex justify-between items-center">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">⚽</span>
            <div className="flex flex-col">
              <span className="text-md font-black tracking-widest text-emerald-400 uppercase">HalısahaPro</span>
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Stadyum & Spor Kompleksleri</span>
            </div>
          </div>

          {/* 🚀 GÜNCELLEME: Menüler güncellendi, kayma hedefleri eklendi */}
          <div className="hidden md:flex items-center gap-8 text-xs font-bold uppercase tracking-wider text-slate-200">
            <a href="#" className="hover:text-emerald-400 transition">Ana Sayfa</a>
            <a href="#rezervasyon" className="hover:text-emerald-400 transition text-emerald-400">Sahalarımız</a>
            <a href="#hakkimizda" className="hover:text-emerald-400 transition">Hakkımızda</a>
            <a href="#iletisim" className="hover:text-emerald-400 transition">İletişim</a>
          </div>

          <div>
            <a href="#rezervasyon" className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black px-4.5 py-3 rounded-2xl shadow-md shadow-emerald-900/20 transition duration-200">
              Şimdi Yer Kap 🏆
            </a>
          </div>
        </div>
      </nav>

      <main className="flex-grow pb-16">
        
        {/* HALI SAHA KİMLİK KART */}
        <div className="bg-gradient-to-b from-emerald-50/50 via-emerald-50/20 to-slate-50 border-b border-slate-200/50 py-12 px-4">
          <div className="max-w-3xl mx-auto flex flex-col md:flex-row gap-8 items-center">
            <div className="flex-1 text-left w-full space-y-3">
              <span className="text-[10px] font-black uppercase tracking-widest text-emerald-800 bg-emerald-200/50 border border-emerald-200 px-3 py-1 rounded-lg">Resmî Rezervasyon Sayfası</span>
              <h1 className="text-4xl font-black tracking-tight text-slate-950">{saha.saha_adi}</h1>
              <p className="text-sm font-medium text-slate-500">📍 {saha.konum || "Halı Saha Kompleksi"}</p>
              
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mt-6">
                <div className="bg-white border border-slate-200 p-3 rounded-2xl shadow-xs">
                  <span className="block text-[8px] font-bold text-slate-400 uppercase tracking-wider">Zemin</span>
                  <span className="text-xs font-black text-slate-800 block mt-0.5">{saha.zemin || "Premium Çim"}</span>
                </div>
                <div className="bg-white border border-slate-200 p-3 rounded-2xl shadow-xs">
                  <span className="block text-[8px] font-bold text-slate-400 uppercase tracking-wider">Saha Tipi</span>
                  <span className="text-xs font-black text-slate-800 block mt-0.5">{saha.saha_tipi || "Kapalı / Isıtmalı"}</span>
                </div>
                <div className="bg-white border border-slate-200 p-3 rounded-2xl shadow-xs">
                  <span className="block text-[8px] font-bold text-slate-400 uppercase tracking-wider">Kapasite</span>
                  <span className="text-xs font-black text-slate-800 block mt-0.5">{saha.kapasite || "7 vs 7 / Çift Kale"}</span>
                </div>
                <div className="bg-white border border-slate-200 p-3 rounded-2xl shadow-xs">
                  <span className="block text-[8px] font-bold text-slate-400 uppercase tracking-wider">Soyunma Odası</span>
                  <span className="text-xs font-black text-slate-800 block mt-0.5">{saha.soyunma_odasi || "🚿 Sıcak Duş"}</span>
                </div>
                <div className="bg-white border border-slate-200 p-3 rounded-2xl shadow-xs">
                  <span className="block text-[8px] font-bold text-slate-400 uppercase tracking-wider">Krampon</span>
                  <span className="text-xs font-black text-slate-800 block mt-0.5">{saha.krampon_kiralama || "👟 Kiralama Mevcut"}</span>
                </div>
                <div className="bg-white border border-slate-200 p-3 rounded-2xl shadow-xs">
                  <span className="block text-[8px] font-bold text-slate-400 uppercase tracking-wider">Yelek & Top</span>
                  <span className="text-xs font-black text-slate-800 block mt-0.5">{saha.ekstralar || "⚽ Bedava Veriliyor"}</span>
                </div>
              </div>
            </div>
            <div className="w-full md:w-64 h-52 relative rounded-3xl overflow-hidden border-2 border-white shadow-xl flex-shrink-0 bg-slate-100">
              <img 
                src={saha.gorsel_url || "https://images.unsplash.com/photo-1508098682722-e99c43a406b2?auto=format&fit=crop&w=500&q=80"} 
                alt={saha.saha_adi} 
                className="w-full h-full object-cover" 
              />
            </div>
          </div>
        </div>

        {/* REZERVASYON VE TRANSFER SEKME BUTONLARI */}
        <div className="max-w-3xl mx-auto mt-10 px-4">
          <div className="flex bg-white p-1.5 rounded-2xl border border-slate-200 shadow-sm max-w-md mx-auto">
            <button 
              onClick={() => setAktifTab("rezervasyon")} 
              className={`flex-1 py-3 text-xs font-black rounded-xl transition-all ${aktifTab === "rezervasyon" ? "bg-slate-900 text-white shadow-md" : "text-slate-500 hover:text-slate-800"}`}
            >
              📅 Rezervasyon Yap
            </button>
            <button 
              onClick={() => setAktifTab("transfer")} 
              className={`flex-1 py-3 text-xs font-black rounded-xl transition-all ${aktifTab === "transfer" ? "bg-slate-900 text-white shadow-md" : "text-slate-500 hover:text-slate-800"}`}
            >
              🏃‍♂️ Transfer Tahtası ({ilanlar.length})
            </button>
          </div>
        </div>

        {/* ETKİLEŞİM ALANI */}
        <div id="rezervasyon" className="max-w-3xl mx-auto mt-6 px-4 space-y-8">
          
          {aktifTab === "rezervasyon" ? (
            /* REZERVASYON SEKME DETAYI */
            <div className="space-y-8 animate-in fade-in duration-150">
              {/* 14 GÜNLÜK GENİŞ GÜN SEÇİCİ */}
              <div className="space-y-3 text-left">
                <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400">1. Maç Gününü Seçin (14 Günlük Geniş Takvim)</label>
                <div className="flex gap-2.5 overflow-x-auto pb-3 scrollbar-none snap-x">
                  {gunler.map((gun) => (
                    <button 
                      key={gun.id} 
                      onClick={() => setSeciliTarih(gun.isoTarih)} 
                      className={`py-3 px-5 rounded-2xl text-center border text-sm min-w-[90px] snap-center transition-all duration-300 flex-shrink-0 ${
                        seciliTarih === gun.isoTarih 
                          ? "bg-emerald-900 border-emerald-900 text-white font-bold shadow-lg shadow-emerald-900/20 scale-[1.02] -translate-y-0.5" 
                          : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100/70"
                      }`}
                    >
                      <span className="block text-[9px] font-black uppercase tracking-wider opacity-90">{gun.adi}</span>
                      <span className="text-sm font-black block mt-0.5">{gun.text}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* SAAT TABLOSU VE DURUM ÇUBUĞU */}
              <div className="space-y-4 text-left">
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 border-b border-slate-200 pb-3">
                  <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400">2. Seans ve Ücret Seçimi (Gece Seansları Dahil)</label>
                  <div className="flex flex-wrap gap-3 text-[10px] font-extrabold text-slate-500">
                    <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-md bg-emerald-500"></span>Müsait (Boş)</span>
                    <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-md bg-slate-300"></span>Onay Bekliyor</span>
                    <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-md bg-indigo-500"></span>Fiks Abone</span>
                    <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-md bg-rose-400"></span>Dolu</span>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {slots.map((slot) => {
                    let renkSinifi = "";
                    let durumMetni = "";

                    if (slot.status === "bos") {
                      renkSinifi = "bg-white border-slate-200 text-slate-900 hover:border-emerald-500 hover:bg-emerald-50/20 hover:shadow-lg hover:shadow-emerald-500/5 hover:-translate-y-1 cursor-pointer";
                      durumMetni = `Müsait • Ücret: ${slot.fiyat} ⚽`;
                    } else if (slot.status === "bekliyor") {
                      renkSinifi = "bg-slate-100/50 border-slate-200/60 text-slate-400 cursor-not-allowed";
                      durumMetni = "Onay Bekliyor (EFT Kontrolü)";
                    } else if (slot.status === "fiks") {
                      renkSinifi = "bg-indigo-50/70 border-indigo-200/80 border-dashed text-indigo-800 line-through cursor-not-allowed";
                      durumMetni = "🔒 Fiks Seans (Süresiz Abone)";
                    } else if (slot.status === "onaylandi") {
                      renkSinifi = "bg-rose-50/50 border-rose-100 text-rose-400 line-through cursor-not-allowed";
                      durumMetni = "Dolu Seans (Maç Saati)";
                    }

                    return (
                      <button 
                        key={slot.id} 
                        onClick={() => handleSlotSelect(slot)} 
                        disabled={!slot.available} 
                        className={`p-5 rounded-2xl border text-left flex justify-between items-center transition-all duration-300 ${renkSinifi}`}
                      >
                        <div className="flex flex-col">
                          <span className="font-black text-lg tracking-tight">{slot.time}</span>
                          <span className="text-[11px] font-bold opacity-80 mt-1">{durumMetni}</span>
                        </div>
                        {slot.available && (
                          <span className="text-[9px] font-black uppercase tracking-wider bg-emerald-100 border border-emerald-200 text-emerald-800 px-2.5 py-1 rounded-lg">
                            Kapora: {slot.kapora}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            /* TRANSFER PANOSU SEKME DETAYI */
            <div className="space-y-4 text-left animate-in fade-in duration-150">
              <div className="flex justify-between items-center">
                <div className="text-left">
                  <h2 className="text-sm font-black uppercase tracking-widest text-slate-950">🏃‍♂️ Kadroda Eksik mi Var? / Transfer Tahtası</h2>
                  <p className="text-xs text-slate-400 mt-1 font-medium">Bu sahada son dakikada adam arayan kaptanlar ve serbest oyuncular</p>
                </div>
                <button 
                  onClick={() => setIsIlanModalOpen(true)} 
                  className="bg-indigo-600 hover:bg-indigo-500 hover:-translate-y-0.5 active:translate-y-0 text-white text-xs font-black px-4 py-2.5 rounded-2xl shadow-md shadow-indigo-600/10 transition duration-200"
                >
                  + Adam Lazım
                </button>
              </div>

              <div className="space-y-3">
                {ilanlar.length > 0 ? (
                  ilanlar.map((ilan) => {
                    const kaptanAdi = ilan?.kaptan_adi || ilan?.kaptan || "Kaptan";
                    const saatSlotu = ilan?.saat_slotu || ilan?.mac_saati || "Belirtilmemiş";
                    return (
                      <div key={ilan.id} className="bg-white border border-slate-200 p-5 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition hover:border-slate-300 duration-300">
                        <div className="text-left space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-[9px] font-black text-indigo-800 bg-indigo-50 border border-indigo-100 px-2.5 py-1 rounded-lg uppercase tracking-wider">Aranan: {ilan.pozisyon}</span>
                            <span className="text-[11px] font-bold text-slate-400">⏰ {saatSlotu}</span>
                          </div>
                          <p className="text-sm font-black text-slate-900 mt-1.5">Kaptan {kaptanAdi}'ın Takımı</p>
                          <p className="text-xs text-slate-500 leading-relaxed font-medium">{ilan.aciklama}</p>
                        </div>
                        <button 
                          onClick={() => transferWhatsAppKöprüsü(ilan)} 
                          className="w-full sm:w-auto px-5 py-3 bg-slate-900 hover:bg-slate-800 text-white text-xs font-black rounded-2xl transition duration-200 flex items-center justify-center gap-1.5"
                        >
                          ⚽ Kadroya Katıl
                        </button>
                      </div>
                    );
                  })
                ) : (
                  <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-400 font-medium">
                    📌 Henüz bu saha için açık ilan bırakılmamış. Kadronuzda eksik varsa hemen ilk ilanı verin!
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 🚀 GÜNCELLEME: ŞIK HAKKIMIZDA BÖLÜMÜ 🚀 */}
          <div id="hakkimizda" className="pt-8 border-t border-slate-200 text-left space-y-3 scroll-mt-24">
            <h3 className="text-sm font-black uppercase tracking-widest text-slate-950">🏟️ Tesisimiz Hakkında</h3>
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <p className="text-xs text-slate-600 leading-relaxed font-medium">
                Siz değerli sporseverlere en üst kalitede futbol deneyimi sunmak amacıyla dizayn edilen tesisimiz, profesyonel standartlarda çim zemini ve her mevsim konforlu maç yapmanızı sağlayan modern altyapısı ile hizmet vermektedir. Sıcak duş imkanı sunan soyunma odalarımız, krampon kiralama hizmetimiz ve her rezervasyona ücretsiz sağlanan yelek & top gibi ekstralarımızla futbol heyecanını eksiksiz yaşamanızı hedefliyoruz.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-bold text-slate-700 pt-2 border-t border-slate-100">
                <div className="flex items-center gap-2">🟢 <span className="text-slate-500">Çalışma Saatleri:</span> Her Gün 16:00 - 03:00</div>
                <div className="flex items-center gap-2">🟢 <span className="text-slate-500">Rezervasyon Tipi:</span> Günlük ve Haftalık Fiks</div>
              </div>
            </div>
          </div>

          {/* HARİTA VE İLETİŞİM ALANI */}
          <div id="iletisim" className="space-y-3 scroll-mt-24 text-left">
            <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400">Ulaşım ve Canlı Konum Haritası</label>
            <div className="w-full h-48 rounded-3xl overflow-hidden border border-slate-200 shadow-sm transition hover:shadow-md duration-300 bg-slate-100">
              <iframe 
                src={saha.harita_embed_url || "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3007.288599427015!2d29.048866176566023!3d41.08567281440071!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x14cab61605ef5cb7%3A0x70fc0b47188b2ea9!2sBo%C4%9Fazi%C3%A7i%20%C3%9Yniversitesi!5e0!3m2!1str!2str"} 
                className="w-full h-full border-none" 
                allowFullScreen="" 
                loading="lazy"
              ></iframe>
            </div>
          </div>

        </div>
      </main>

      {/* REZERVASYON MODAL FORMU */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white w-full max-w-sm rounded-3xl p-6 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex justify-between items-start mb-5 text-left">
              <div>
                <h3 className="text-lg font-black text-slate-950">Yerini Ayırt Kaptan! 🏆</h3>
                <p className="text-xs text-slate-400 mt-1 font-medium">Maç Saati: <span className="text-emerald-600 font-black">{selectedSlot?.time}</span></p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600 text-sm font-bold bg-slate-100 w-7 h-7 rounded-full flex items-center justify-center">✕</button>
            </div>
            <form onSubmit={handleFormSubmit} className="space-y-4">
              <div className="space-y-1 text-left">
                <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest">Adın Soyadın (Kaptan)</label>
                <input required type="text" placeholder="Örn: Ahmet Yılmaz" value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold focus:outline-none focus:border-emerald-500" />
              </div>
              <div className="space-y-1 text-left">
                <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest">Telefon Numaran</label>
                <input required type="tel" placeholder="0555 555 55 55" value={customerPhone} onChange={(e) => handlePhoneChange(e, setCustomerPhone)} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold focus:outline-none focus:border-emerald-500" maxLength={14} />
              </div>
              <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 text-[11px] text-amber-800 font-semibold leading-relaxed text-left">
                ⚠️ Yerimizi kesinleştirmek için <strong>{selectedSlot?.kapora}</strong> kapora ödemesiyle ilgili işletme seninle iletişime geçecektir kaptan.
              </div>
              <button type="submit" className="w-full p-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl text-sm font-black shadow-lg shadow-emerald-600/10 transition-all">Maçı Onaya Gönder 🚀</button>
            </form>
          </div>
        </div>
      )}

      {/* TRANSFER İLANI EKLEME MODALI */}
      {isIlanModalOpen && (
        <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white w-full max-w-sm rounded-3xl p-6 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex justify-between items-start mb-5 text-left">
              <div>
                <h3 className="text-lg font-black text-slate-950">Acil Adam Aranıyor! 🏃‍♂️</h3>
                <p className="text-xs text-slate-400 mt-1 font-medium">İlan bırak, serbest oyuncular WhatsApp'tan sana yazsın.</p>
              </div>
              <button onClick={() => setIsIlanModalOpen(false)} className="text-slate-400 hover:text-slate-600 text-sm font-bold bg-slate-100 w-7 h-7 rounded-full flex items-center justify-center">✕</button>
            </div>
            <form onSubmit={handleIlanSubmit} className="space-y-4">
              <div className="space-y-1 text-left">
                <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest">Kaptan Adın</label>
                <input required type="text" placeholder="Örn: Yusuf" value={yeniKaptan} onChange={(e) => setYeniKaptan(e.target.value)} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold focus:outline-none" />
              </div>
              
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1 text-left">
                  <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest">Aranan Mevki</label>
                  <select value={yeniPozisyon} onChange={(e) => setYeniPozisyon(e.target.value)} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-black text-slate-700">
                    <option value="Kaleci">Kaleci (Panter)</option>
                    <option value="Defans / Stoper">Kemik Defans</option>
                    <option value="Orta Saha">Orta Saha (Taktisyen)</option>
                    <option value="Forvet / Golcü">Bitirici Forvet</option>
                    <option value="Herhangi">Fark Etmez</option>
                  </select>
                </div>
                <div className="space-y-1 text-left">
                  <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest">Maç Saati</label>
                  <select value={yeniSaat} onChange={(e) => setYeniSaat(e.target.value)} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-black focus:outline-none text-slate-700">
                    {saatSablonu.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>

              <div className="space-y-1 text-left">
                <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest">Telefon Numaran</label>
                <input required type="tel" placeholder="İletişim Numaran" value={yeniTel} onChange={(e) => handlePhoneChange(e, setYeniTel)} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-semibold focus:outline-none" maxLength={14} />
              </div>
              
              <div className="space-y-1 text-left">
                <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest">İlan Açıklaması</label>
                <textarea required placeholder="Örn: Kalemiz boş, eldiveni olan güvenilir bir panter lazım..." value={yeniAciklama} onChange={(e) => setYeniAciklama(e.target.value)} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-medium h-20 resize-none focus:outline-none" />
              </div>

              <button type="submit" className="w-full p-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-sm font-black shadow-lg shadow-indigo-600/10 transition-all">İlanı Tahtaya Çak 📌</button>
            </form>
          </div>
        </div>
      )}

      {/* CLASSIC FOOTER */}
      <footer className="bg-emerald-950 text-slate-200 border-t border-emerald-900/60 pt-16 pb-12 transition-all duration-300">
        <div className="max-w-5xl mx-auto px-6 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8 text-left">
          
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="text-2xl">⚽</span>
              <span className="text-md font-black uppercase tracking-widest text-emerald-300">HalısahaPro</span>
            </div>
            <p className="text-xs text-slate-300/80 leading-relaxed font-medium">
              Spor kompleksleri, halı sahalar ve spor tesisleri için geliştirilmiş yeni nesil akıllı rezervasyon ve yönetim otomasyonu stadyum ağı.
            </p>
          </div>

          <div className="space-y-4">
            <h4 className="text-xs font-black uppercase tracking-widest text-emerald-300">Kurumsal</h4>
            <ul className="space-y-2.5 text-xs text-slate-300/70 font-semibold">
              <li><a href="#hakkimizda" className="hover:text-emerald-400 transition">Hakkımızda</a></li>
              <li><a href="#" className="hover:text-emerald-400 transition">Hizmet Politikamız</a></li>
              <li><a href="#" className="hover:text-emerald-400 transition">Kullanım Şartları</a></li>
              <li><a href="#" className="hover:text-emerald-400 transition">Gizlilik Sözleşmesi</a></li>
            </ul>
          </div>

          <div className="space-y-4">
            <h4 className="text-xs font-black uppercase tracking-widest text-emerald-300">Kaptan Destek</h4>
            <ul className="space-y-2.5 text-xs text-slate-300/70 font-semibold">
              <li><a href="#" className="hover:text-emerald-400 transition">Nasıl Rezervasyon Yapılır?</a></li>
              <li><a href="#" className="hover:text-emerald-400 transition">Sıkça Sorulan Sorular</a></li>
              <li>
                {/* 🚀 DÜZELTME: Arrow fonksiyon kaldırıldı, doğrudan güvenli string dönüştüren metodla çağrıldı 🚀 */}
                <a 
                  href={`https://wa.me/${whatsappFormatliNumara(saha?.iletisim_no)}?text=Selam%20Kaptan!%20Rezervasyonlar%20ve%20odeme%20hakkinda%20sorum%20vardi.`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-emerald-400 transition"
                >
                  💬 Tesis Sorumlusuna Yaz
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-4">
            <h4 className="text-xs font-black uppercase tracking-widest text-emerald-300">İletişim & Konum</h4>
            <ul className="space-y-3 text-xs text-slate-300/70 font-semibold">
              <li className="flex items-start gap-2">
                <span>📍</span>
                <span>{saha?.konum || "Halı Saha Kompleksi"}</span>
              </li>
              <li className="flex items-center gap-2">
                <span>📞</span>
                <span>{saha?.iletisim_no || "+90 212 123 45 67"}</span>
              </li>
              <li className="flex items-center gap-2">
                <span>✉️</span>
                <span>info@halisahapro.com</span>
              </li>
            </ul>
          </div>

        </div>

        <div className="max-w-5xl mx-auto px-6 mt-12 pt-6 border-t border-emerald-900/60 flex flex-col md:flex-row justify-between items-center gap-4 text-[11px] text-slate-400 font-semibold">
          <p>© 2026 HalısahaPro Stadyum Ağı. Tüm hakları saklıdır.</p>
        </div>
      </footer>

    </div>
  );
}