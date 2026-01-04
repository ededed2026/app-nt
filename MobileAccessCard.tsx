
import React, { useState, useEffect } from 'react';

const MobileAccessCard: React.FC = () => {
  const [url, setUrl] = useState(window.location.href);
  const [copied, setCopied] = useState(false);
  
  // Try to detect if we are in a sandbox and update URL
  useEffect(() => {
    if (window.location.href.includes('about:srcdoc') || window.location.href === 'about:blank') {
      setUrl('Lütfen tarayıcı adresini buraya yapıştırın');
    } else {
      setUrl(window.location.href);
    }
  }, []);

  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(url)}`;

  const copyUrl = () => {
    if (url.startsWith('http')) {
      navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <section className="bg-gray-900 rounded-2xl border border-gray-800 p-6">
      <h2 className="text-lg font-semibold mb-4 flex items-center gap-2 text-blue-400">
        <i className="fa-solid fa-mobile-screen-button"></i> Mobil Erişim Merkezi
      </h2>
      
      <div className="space-y-5">
        <div className="flex flex-col items-center gap-4 bg-white p-6 rounded-xl shadow-inner">
          <img 
            src={qrUrl} 
            alt="QR Code" 
            className="w-48 h-48 sm:w-56 sm:h-56 object-contain"
            onError={(e) => (e.currentTarget.src = 'https://via.placeholder.com/300?text=QR+Hata')}
          />
          <div className="text-center">
            <span className="text-gray-900 text-[10px] font-black uppercase tracking-[0.2em]">Telefonunla Tara</span>
          </div>
        </div>

        <div className="space-y-3">
          <label className="text-[10px] text-gray-500 uppercase font-bold ml-1">Uygulama Adresi (URL)</label>
          <div className="relative">
            <input 
              type="text" 
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className="w-full bg-gray-950 border border-gray-700 rounded-lg py-2 px-3 text-xs text-blue-300 focus:border-blue-500 outline-none transition-colors"
              placeholder="https://..."
            />
            <button 
              onClick={copyUrl}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white"
            >
              <i className={`fa-solid ${copied ? 'fa-check text-green-500' : 'fa-copy'}`}></i>
            </button>
          </div>
          
          <p className="text-[10px] text-yellow-500/80 leading-tight italic px-1">
            * QR kod çalışmazsa, tarayıcınızın en üstündeki gerçek linki buraya yapıştırıp tekrar taratın.
          </p>

          <div className="pt-2 border-t border-gray-800">
            <div className="text-xs space-y-3 text-gray-400">
              <div className="flex gap-3 items-start">
                <span className="w-5 h-5 rounded-full bg-blue-600/20 text-blue-400 flex items-center justify-center shrink-0 font-bold text-[10px]">1</span>
                <p>iPhone kamerasını QR koda tutun ve çıkan linke dokunun.</p>
              </div>
              <div className="flex gap-3 items-start">
                <span className="w-5 h-5 rounded-full bg-blue-600/20 text-blue-400 flex items-center justify-center shrink-0 font-bold text-[10px]">2</span>
                <p>Safari'de en alttaki <i className="fa-solid fa-arrow-up-from-bracket mx-1 text-blue-400"></i> (Paylaş) ikonuna basın.</p>
              </div>
              <div className="flex gap-3 items-start">
                <span className="w-5 h-5 rounded-full bg-blue-600/20 text-blue-400 flex items-center justify-center shrink-0 font-bold text-[10px]">3</span>
                <p><strong>"Ana Ekrana Ekle"</strong> seçeneğini bulun ve onaylayın.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default MobileAccessCard;
