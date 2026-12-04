import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { ROUTE_PATHS } from '../routePaths';

// Text content for the home page (services, materials, prices, process, FAQ).
// Figures are the same as on the price page and FAQ — keep in sync.
const SERVICES = [
  {
    title: 'Hydroizolácia plochej strechy',
    text: 'Nová hydroizolačná fólia na rodinné domy, bytové aj priemyselné objekty. Pred prácami posúdime skladbu, detaily a odvodnenie, potom navrhneme systém na mieru.',
    to: ROUTE_PATHS.priceLanding,
    cta: 'Orientačný cenník',
  },
  {
    title: 'Zateplenie plochej strechy',
    text: 'Tepelná izolácia a nová hydroizolácia v jednom. Vo väčšine prípadov sa dá strecha zatepliť dodatočne, bez búrania pôvodnej skladby až na nosnú konštrukciu.',
    to: ROUTE_PATHS.services,
    cta: 'Naše služby',
  },
  {
    title: 'Oprava zatekajúcej strechy',
    text: 'Najprv nájdeme príčinu zatekania, potom podľa stavu navrhneme lokálnu opravu alebo rekonštrukciu. Pri havarijnom stave vieme zasiahnuť do 48 hodín.',
    to: ROUTE_PATHS.sosLanding,
    cta: 'Havarijný zásah',
  },
];

const PRICE_TIERS = [
  { label: 'Samotná hydroizolačná fólia (jednovrstvový systém)', price: '15 – 30 €/m²' },
  { label: 'Neizolovaná plochá strecha – kompletná skladba', price: '30 – 50 €/m²' },
  { label: 'Izolovaná plochá strecha (s tepelnou izoláciou)', price: '80 – 100 €/m²' },
  { label: 'Pochôdzna terasa', price: 'od 140 €/m²' },
  { label: 'Zelená strecha (extenzívna)', price: 'od 170 €/m²' },
];

const STEPS = [
  { title: 'Bezplatná obhliadka', text: 'Technik príde na strechu, zmeria plochu a posúdi stav skladby, detailov a odvodnenia.' },
  { title: 'Cenová ponuka písomne', text: 'Dostanete rozpis prác a materiálu s pevnou cenou. Ponuka je nezáväzná.' },
  { title: 'Príprava a realizácia', text: 'Vyčistíme strechu, opravíme podklad a detaily (atiky, vpuste, prestupy) a položíme hydroizoláciu. Väčšina prác trvá niekoľko dní.' },
  { title: 'Kontrola a záruka', text: 'Skontrolujeme vodotesnosť, strechu odovzdáme a vystavíme záruku až 15 rokov.' },
];

const FAQ_ITEMS = [
  {
    q: 'Koľko stojí hydroizolácia plochej strechy?',
    a: 'Samotná hydroizolačná fólia vychádza orientačne na 15 – 30 €/m², kompletná skladba neizolovanej strechy na 30 – 50 €/m² a izolovaná strecha na 80 – 100 €/m². Presnú cenu stanovíme až po bezplatnej obhliadke podľa stavu strechy a veľkosti plochy.',
  },
  {
    q: 'Aký je rozdiel medzi PVC, TPO a EPDM fóliou?',
    a: 'PVC a TPO fólie sa zvárajú horúcim vzduchom a majú životnosť okolo 40 – 50 rokov, EPDM kaučuková fólia vydrží pri správnej montáži aj 50 až 80 rokov a je veľmi pružná. Najvhodnejší materiál odporučíme priamo na mieste.',
  },
  {
    q: 'Ako dlho trvá rekonštrukcia plochej strechy?',
    a: 'Bežná rekonštrukcia rodinného domu zaberie zvyčajne 5 až 10 pracovných dní, pri zateplení alebo oprave konštrukcie 2 až 3 týždne.',
  },
  {
    q: 'Dá sa plochá strecha zatepliť dodatočne?',
    a: 'Vo väčšine prípadov áno. Existujúca skladba sa dá zatepliť novou vrstvou tepelnej izolácie a prekryť novou hydroizolačnou fóliou. Konkrétne riešenie závisí od stavu strechy, preto ju najprv posúdime na mieste.',
  },
];

export const HomeIntro: React.FC = () => (
  <section className="py-16 bg-white border-t border-slate-100">
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Intro + services */}
      <div className="max-w-3xl mb-10">
        <h2 className="text-2xl sm:text-3xl font-black text-slate-900 uppercase tracking-tight mb-4">
          Hydroizolácia a zateplenie plochých striech
        </h2>
        <p className="text-slate-600 leading-relaxed">
          TMS HYDRA sídli v Palárikove a plochým strechám sa venuje viac ako 12 rokov. Robíme
          hydroizoláciu, zateplenie aj opravy zatekajúcich striech na rodinných domoch,
          bytových domoch a priemyselných objektoch po celom Slovensku. Na naše realizácie
          poskytujeme záruku až 15 rokov a obhliadka strechy je vždy zdarma.
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-6 mb-16">
        {SERVICES.map((s) => (
          <div key={s.title} className="p-6 bg-slate-50 rounded-2xl border border-slate-100 flex flex-col">
            <h3 className="font-black text-slate-900 mb-2">{s.title}</h3>
            <p className="text-slate-600 text-sm leading-relaxed mb-4 flex-1">{s.text}</p>
            <Link to={s.to} className="inline-flex items-center gap-2 text-blue-600 font-bold text-sm hover:text-blue-700">
              {s.cta}
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ))}
      </div>

      {/* Prices */}
      <div className="mb-16">
        <h2 className="text-2xl sm:text-3xl font-black text-slate-900 uppercase tracking-tight mb-2">
          Orientačné ceny
        </h2>
        <p className="text-slate-600 mb-6 max-w-3xl">
          Skutočná cena závisí od stavu strechy, sklonu, materiálu a dostupnosti objektu.
          Záväznú cenovú ponuku pripravíme vždy až po bezplatnej obhliadke.
        </p>
        <div className="space-y-3 max-w-3xl">
          {PRICE_TIERS.map((t) => (
            <div key={t.label} className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 p-4 bg-slate-50 rounded-xl border border-slate-100">
              <span className="font-bold text-slate-700">{t.label}</span>
              <span className="text-blue-600 font-black whitespace-nowrap">{t.price}</span>
            </div>
          ))}
        </div>
        <Link to={ROUTE_PATHS.priceLanding} className="inline-flex items-center gap-2 mt-5 text-blue-600 font-bold hover:text-blue-700">
          Celý cenník hydroizolácie plochej strechy
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Process */}
      <div className="mb-16">
        <h2 className="text-2xl sm:text-3xl font-black text-slate-900 uppercase tracking-tight mb-6">
          Ako prebieha práca
        </h2>
        <ol className="grid sm:grid-cols-2 gap-4">
          {STEPS.map((s, i) => (
            <li key={s.title} className="flex gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100">
              <span className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-600 text-white font-black flex items-center justify-center">
                {i + 1}
              </span>
              <div>
                <p className="font-black text-slate-900">{s.title}</p>
                <p className="text-slate-600 text-sm leading-relaxed">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>

      {/* FAQ */}
      <div>
        <h2 className="text-2xl sm:text-3xl font-black text-slate-900 uppercase tracking-tight mb-6">
          Časté otázky
        </h2>
        <div className="space-y-4 max-w-3xl">
          {FAQ_ITEMS.map((f) => (
            <div key={f.q} className="p-5 bg-white rounded-2xl border border-slate-100 shadow-sm">
              <h3 className="font-black text-slate-900 mb-2">{f.q}</h3>
              <p className="text-slate-600 text-sm leading-relaxed">{f.a}</p>
            </div>
          ))}
        </div>
        <Link to={ROUTE_PATHS.faq} className="inline-flex items-center gap-2 mt-5 text-blue-600 font-bold hover:text-blue-700">
          Všetky časté otázky
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </div>
  </section>
);
