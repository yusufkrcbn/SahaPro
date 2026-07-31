"use client";
import React, { useState } from 'react';

export default function LandingPage() {
  const [demoTab, setDemoTab] = useState("grid"); // grid, analiz, transfer

  // WhatsApp Köprüsü
  const iletisimNumarasi = "905530838001";
  const hazirMesaj = encodeURIComponent("Selam kanka, HalısahaPro sistemi için fiyat teklifi ve detaylı bilgi almak istiyorum. ⚽");

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans antialiased scroll-smooth">
      
      {/* TRADITIONAL NAVBAR */}
      <nav className="fixed w-full bg-white/90 backdrop-blur-md z-50 border-b border-slate-200/60 px-6 py-4">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">⚽</span>
            <div className="flex flex-col text-left">
              <span className="text-md font-black tracking-widest text-emerald-900 uppercase">HalısahaPro</span>
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Stadyum Network</span>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <a href="#ozellikler" className="text-xs font-bold uppercase tracking-wider text-slate-600 hover:text-slate-900 transition">Özellikler</a>
            <a href="#canli-ekranlar" className="text-xs font-bold uppercase tracking-wider text-slate-600 hover:text-slate-900 transition">Canlı Ekranlar</a>
            <a href="#iletisim" className="text-xs font-bold uppercase tracking-wider text-slate-600 hover:text-slate-900 transition">İletişim</a>
            <a href="/panel" className="bg-emerald-600 text-white text-xs font-black px-5 py-3 rounded-xl hover:bg-emerald-500 transition shadow-sm">
              Yönetici Girişi
            </a>
          </div>
        </div>
      </nav>

      {/* HERO SECTION */}
      <section className="pt-36 pb-16 px-6 text-center bg-gradient-to-b from-emerald-50/40 via-transparent to-transparent">
        <div className="max-w-4xl mx-auto space-y-6">
          <span className="text-[10px] font-black uppercase tracking-widest text-emerald-800 bg-emerald-100 border border-emerald-200 px-4 py-1.5 rounded-full">
            %100 Yerli ve Akıllı Saha Yönetim Yazılımı
          </span>
          <h1 className="text-5xl md:text-7xl font-black text-slate-950 tracking-tighter leading-tight">
            Sahanınız İçin Yazdığımız <br/>
            <span className="bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">O Muazzam Sistemle Tanışın.</span>
          </h1>
          <p className="text-base md:text-lg text-slate-600 max-w-2xl mx-auto font-medium leading-relaxed">
            Müşterileriniz için pürüzsüz bir rezervasyon gridi, sizin için geçmiş ayların performansını çıkaran AI destekli finans paneli. Her şey tek kod tabanında hazır kanka!
          </p>
          <div className="flex justify-center gap-4 pt-2">
            <a href="#canli-ekranlar" className="bg-slate-900 text-white font-black px-8 py-4 rounded-2xl hover:bg-slate-800 transition shadow-lg text-sm">
              Canlı Ekranları İncele 👇
            </a>
            <a href={`https://wa.me/${iletisimNumarasi}?text=${hazirMesaj}`} target="_blank" rel="noopener noreferrer" className="bg-emerald-600 text-white font-black px-8 py-4 rounded-2xl hover:bg-emerald-500 transition shadow-lg text-sm flex items-center gap-1.5">
              💬 Fiyat Teklifi Al
            </a>
          </div>
        </div>
      </section>

      {/* 📸 CANLI EKRANLAR & GERÇEK ARAYÜZ MOCKUP BÖLÜMÜ 📸 */}
      <section id="canli-ekranlar" className="py-16 px-4 bg-slate-100 border-t border-slate-200">
        <div className="max-w-5xl mx-auto space-y-8">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <h2 className="text-3xl font-black tracking-tighter text-slate-950">Sistemimizden Canlı Arayüz Fotoğrafları</h2>
            <p className="text-sm text-slate-500 font-semibold">Tesis yönetim panelimizden ve müşteri slug sayfamızdan birebir kodlanmış canlı görüntüler.</p>
          </div>

          {/* İNTERAKTİF SEÇİCİ BUTONLAR */}
          <div className="flex bg-white p-1 rounded-2xl border border-slate-200 max-w-lg mx-auto shadow-xs">
            <button 
              type="button"
              onClick={() => setDemoTab("grid")} 
              className={`flex-1 py-3 text-xs font-black rounded-xl transition-all ${demoTab === "grid" ? "bg-emerald-600 text-white shadow-sm" : "text-slate-500 hover:text-slate-800"}`}
            >
              📅 14 Günlük Grid (Müşteri)
            </button>
            <button 
              type="button"
              onClick={() => setDemoTab("analiz")} 
              className={`flex-1 py-3 text-xs font-black rounded-xl transition-all ${demoTab === "analiz" ? "bg-slate-900 text-white shadow-sm" : "text-slate-500 hover:text-slate-800"}`}
            >
              📊 Finans & AI (Yönetici)
            </button>
            <button 
              type="button"
              onClick={() => setDemoTab("transfer")} 
              className={`flex-1 py-3 text-xs font-black rounded-xl transition-all ${demoTab === "transfer" ? "bg-indigo-600 text-white shadow-sm" : "text-slate-500 hover:text-slate-800"}`}
            >
              🏃‍♂️ Transfer Panosu
            </button>
          </div>

          {/* GERÇEK EKRAN MOCKUP KUTUSU */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl p-4 sm:p-6 overflow-hidden min-h-[380px] text-left">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-4 mb-4">
              <span className="w-3 h-3 rounded-full bg-rose-400 block"></span>
              <span className="w-3 h-3 rounded-full bg-amber-400 block"></span>
              <span className="w-3 h-3 rounded-full bg-emerald-400 block"></span>
              <span className="text-[11px] text-slate-400 font-bold ml-2">
                {demoTab === "grid" && "halisahapro.com/saha/bosphorus-arena"}
                {demoTab === "analiz" && "halisahapro.com/panel?sekme=analiz"}
                {demoTab === "transfer" && "halisahapro.com/saha/bosphorus-arena?tab=transfer"}
              </span>
            </div>

            {/* KOŞULLU RENDER ALANLARI */}
            {demoTab === "grid" && (
              <div className="space-y-4 transition-all duration-300">
                <div className="border-b border-slate-100 pb-3">
                  <span className="text-[9px] font-black uppercase bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-md">MÜŞTERİ REZERVASYON EKRANI GÖRÜNTÜSÜ</span>
                  <h3 className="text-sm font-black text-slate-900 mt-1">⏱ Seans ve Ücret Seçimi (Gece Seansları Dahil)</h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="p-3.5 rounded-xl border border-slate-200 bg-white flex justify-between items-center"><div className="flex flex-col"><span className="font-black text-sm text-slate-800">20:00 - 21:00</span><span className="text-[10px] font-bold text-emerald-600 mt-0.5">Müsait • Ücret: 1200 TL ⚽</span></div><span className="text-[8px] font-black bg-emerald-50 text-emerald-800 px-2 py-1 rounded-md border border-emerald-100">KAPORA: 400 TL</span></div>
                  <div className="p-3.5 rounded-xl border border-rose-100 bg-rose-50/50 flex justify-between items-center opacity-80"><div className="flex flex-col"><span className="font-black text-sm text-rose-400 line-through">21:00 - 22:00</span><span className="text-[10px] font-bold text-rose-400 mt-0.5">Dolu Seans (Maç Saati)</span></div></div>
                  <div className="p-3.5 rounded-xl border border-indigo-100 bg-indigo-50/60 border-dashed flex justify-between items-center opacity-80"><div className="flex flex-col"><span className="font-black text-sm text-indigo-700 line-through">22:00 - 23:00</span><span className="text-[10px] font-bold text-indigo-500 mt-0.5">🔒 Fiks Seans (Süresiz Abone)</span></div></div>
                  <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-100/70 flex justify-between items-center opacity-70"><div className="flex flex-col"><span className="font-black text-sm text-slate-400">00:00 - 01:00</span><span className="text-[10px] font-bold text-slate-400 mt-0.5">Onay Bekliyor (EFT Kontrolü)</span></div></div>
                </div>
              </div>
            )}

            {demoTab === "analiz" && (
              <div className="space-y-4 transition-all duration-300">
                <div className="border-b border-slate-100 pb-3">
                  <span className="text-[9px] font-black uppercase bg-slate-900 text-white px-2 py-0.5 rounded-md">YÖNETİCİ ANALİZ PANELİ GÖRÜNTÜSÜ</span>
                  <h3 className="text-sm font-black text-slate-900 mt-1">📈 Geçmiş Dönem Aylık Analizi & Finans</h3>
                </div>
                <div className="bg-slate-900 text-slate-100 rounded-2xl p-4 border border-slate-800 flex items-center gap-3">
                  <span className="text-xl">🤖</span>
                  <div className="text-xs font-semibold"><span className="font-black text-indigo-400 block text-[10px] uppercase">HalısahaPro AI</span>Tesis doluluk oranınız mükemmel gidiyor kanka! Özellikle Perşembe ve Cuma akşamları tam doluluk oranına ulaştınız.</div>
                </div>
                <div className="overflow-x-auto pt-2">
                  <table className="w-full text-[11px] border-collapse">
                    <thead>
                      <tr className="bg-slate-50 text-slate-400 font-black border-b border-slate-200">
                        <th className="p-2.5 text-left">DÖNEM / AY</th>
                        <th className="p-2.5 text-left">TOPLAM MAÇ SAATİ</th>
                        <th className="p-2.5 text-left">TOPLAM GELİR (CİRO)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-bold text-slate-700">
                      <tr><td className="p-2.5 text-slate-900 font-black">🗓️ Nisan 2026</td><td className="p-2.5">48 Saat Seans</td><td className="p-2.5 text-emerald-600 font-black">+57,600 TL</td></tr>
                      <tr><td className="p-2.5 text-slate-900 font-black">🗓️ Mayıs 2026</td><td className="p-2.5">52 Saat Seans</td><td className="p-2.5 text-emerald-600 font-black">+62,400 TL</td></tr>
                      <tr><td className="p-2.5 text-slate-900 font-black">🗓️ Haziran 2026</td><td className="p-2.5">60 Saat Seans</td><td className="p-2.5 text-emerald-600 font-black">+72,000 TL</td></tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {demoTab === "transfer" && (
              <div className="space-y-4 transition-all duration-300">
                <div className="border-b border-slate-100 pb-3">
                  <span className="text-[9px] font-black uppercase bg-indigo-50 text-indigo-800 border border-indigo-200 px-2 py-0.5 rounded-md">TRANSFER PANOSU GÖRÜNTÜSÜ</span>
                  <h3 className="text-sm font-black text-slate-900 mt-1">🏃‍♂️ Kadroda Eksik mi Var? / Transfer Tahtası</h3>
                </div>
                <div className="bg-white border border-slate-200 p-4 rounded-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 shadow-xs">
                  <div className="space-y-1 text-left">
                    <div className="flex items-center gap-2">
                      <span className="text-[9px] font-black text-indigo-800 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded-md uppercase tracking-wider">Aranan: Kaleci (Panter)</span>
                      <span className="text-[10px] font-bold text-slate-400">⏰ Bugün 22:00 - 23:00</span>
                    </div>
                    <p className="text-xs font-black text-slate-900 mt-1">Kaptan Yusuf'un Takımı</p>
                    <p className="text-[11px] text-slate-500 font-medium">Kalemiz boş, eldiveni olan güvenilir bir panter lazım kanka...</p>
                  </div>
                  <button type="button" className="bg-slate-900 text-white text-[10px] font-black px-4 py-2.5 rounded-xl flex items-center gap-1">⚽ Kadroya Katıl</button>
                </div>
              </div>
            )}

          </div>
        </div>
      </section>

      {/* DETAYLI ÖZELLİKLER LİSTESİ */}
      <section id="ozellikler" className="py-16 px-6 bg-white border-t border-slate-200 text-left">
        <div className="max-w-5xl mx-auto">
          <h3 className="text-2xl font-black tracking-tighter text-slate-950 text-center mb-12">Sistemin Teknik Kabiliyetleri</h3>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="space-y-2">
              <span className="text-xl block">🔒</span>
              <h4 className="text-base font-black text-slate-900">Güvenli Veritabanı</h4>
              <p className="text-xs text-slate-500 leading-relaxed font-medium">Supabase PostgreSQL mimarisi sayesinde rezervasyon talepleri, yönetici şifreleri ve tüm transfer ilanları şifreli şekilde koruma altındadır.</p>
            </div>
            <div className="space-y-2">
              <span className="text-xl block">💬</span>
              <h4 className="text-base font-black text-slate-900">Doğrudan WhatsApp Köprüsü</h4>
              <p className="text-xs text-slate-500 leading-relaxed font-medium">Telefon numaralarını saniyeler içinde otomatik olarak `90` ülke kodu formatına sokarak hatasız bir şekilde WhatsApp web API'sine yönlendirir.</p>
            </div>
            <div className="space-y-2">
              <span className="text-xl block">⚡</span>
              <h4 className="text-base font-black text-slate-900">Sıfır Gecikme (Next.js & Turbopack)</h4>
              <p className="text-xs text-slate-500 leading-relaxed font-medium">Modern NextJS ve Turbopack derleyicisi ile sayfalar arası sekme geçişleri, takvim yüklemeleri milisaniyeler sürer, kaptanlar beklemez.</p>
            </div>
          </div>
        </div>
      </section>

      {/* 📞 GÜNCELLEME: İLETİŞİM VE FİYAT TEKLİFİ BÖLÜMÜ 📞 */}
      <section id="iletisim" className="py-16 px-6 bg-slate-50 border-t border-slate-200 text-left scroll-mt-20">
        <div className="max-w-3xl mx-auto space-y-6 bg-white border border-slate-200 p-8 rounded-3xl shadow-md text-center">
          <span className="text-3xl block">💰</span>
          <h3 className="text-2xl font-black tracking-tighter text-slate-950">Fiyat Teklifi Almak İstiyor Musunuz?</h3>
          <p className="text-sm text-slate-600 font-medium max-w-lg mx-auto leading-relaxed">
            Tesisinizin kapasitesine, saha sayısına ve özel ihtiyaçlarına göre en uygun lisanslama teklifini çıkarmak için aşağıdaki butona basarak bizimle anında WhatsApp üzerinden iletişime geçebilirsiniz.
          </p>
          <div className="pt-2">
            <a 
              href={`https://wa.me/${iletisimNumarasi}?text=${hazirMesaj}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex bg-emerald-600 hover:bg-emerald-500 text-white font-black px-8 py-4 rounded-2xl shadow-lg shadow-emerald-600/10 transition-all gap-2 items-center text-sm"
            >
              💬 Fiyat Almak İçin Yazın (0553 083 80 01)
            </a>
          </div>
        </div>
      </section>

      {/* CTA CLOSING SECTION */}
      <section className="py-20 px-6 bg-slate-950 text-white text-center relative overflow-hidden">
        <div className="max-w-3xl mx-auto space-y-6 relative z-10">
          <h2 className="text-4xl font-black tracking-tighter leading-tight">Geleceğin Otomasyon Sistemiyle Tanışın</h2>
          <p className="text-xs text-slate-400 font-medium max-w-md mx-auto">HalısahaPro ile tesis yüklerinizi sıfıra indirin, cironuzu bir üst lige taşıyın.</p>
          <div className="pt-2">
            <a href="/panel" className="inline-block bg-gradient-to-r from-amber-500 to-red-600 text-white font-black px-10 py-4 rounded-2xl shadow-xl shadow-red-950 transition transform hover:scale-[1.03] uppercase tracking-widest text-xs">
              Sistemi Ücretsiz Deneyin 🏆
            </a>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="py-10 bg-slate-950 text-slate-600 text-xs font-bold border-t border-slate-900">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p>© 2026 HalısahaPro Stadyum Network. Tüm hakları saklıdır kanka.</p>
        </div>
      </footer>

    </div>
  );
}