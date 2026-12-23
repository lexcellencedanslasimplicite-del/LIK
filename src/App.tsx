import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  Bell, Banknote, BarChart3, CircleHelp, Clapperboard, Compass, Crown,
  Heart, House, LayoutDashboard, LogOut, Mail, MessageCircle, PlusSquare,
  ReceiptText, Search, Settings, ShieldAlert, ShieldCheck, Upload,
  UserRound, UserRoundCheck, Users, Wallet, CreditCard, Coins, Copy,
  CheckCircle2, Menu, X, Globe2, ChevronRight, Send, Eye, EyeOff,
  Share2, BadgeCheck, Image as ImageIcon, Music2, Video
} from 'lucide-react'
import { supabase, supabaseConfigured } from './lib/supabase'

const translations = {
  fr: {
    navHome:'Accueil', navHow:'Comment ça marche', navPrices:'Tarifs', navAbout:'À propos',
    navContact:'Contact', navCreators:'Créateurs', login:'Connexion', signup:'Créer un compte',
    heroTitle:'Le talent mérite plus qu’un simple like.', heroSubtitle:'Découvrez LIKORA, le réseau social qui donne une nouvelle valeur aux interactions.',
    join:'Rejoindre LIKORA', discover:'Découvrir la plateforme', slogan:'Chaque like a de la valeur.',
  },
  en: {
    navHome:'Home', navHow:'How it works', navPrices:'Plans', navAbout:'About',
    navContact:'Contact', navCreators:'Creators', login:'Log in', signup:'Create account',
    heroTitle:'Talent deserves more than a simple like.', heroSubtitle:'Discover LIKORA, the social network that gives a new value to interactions.',
    join:'Join LIKORA', discover:'Explore the platform', slogan:'Every like has value.',
  },
} as const

type Lang = keyof typeof translations

const AppLanguageContext=createContext<{lang:Lang;setLang:(lang:Lang)=>void}>({
  lang:'fr',
  setLang:()=>undefined,
})

function AppLanguageProvider({children}:{children:React.ReactNode}){
  const [lang,setLangState]=useState<Lang>((localStorage.getItem('likora_lang') as Lang)||'fr')
  const setLang=useCallback((next:Lang)=>{
    setLangState(next)
    localStorage.setItem('likora_lang',next)
    document.documentElement.lang=next
  },[])
  useEffect(()=>{
    document.documentElement.lang=lang
  },[lang])
  const value=useMemo(()=>({lang,setLang}),[lang,setLang])
  return <AppLanguageContext.Provider value={value}>{children}</AppLanguageContext.Provider>
}

function useAppLanguage(){
  return useContext(AppLanguageContext)
}

function formatFCFA(millieme: number | bigint): string {
  const value = Number(millieme) / 1000
  return new Intl.NumberFormat('fr-FR', { minimumFractionDigits: value % 1 ? 2 : 0, maximumFractionDigits: 2 }).format(value)
}

function newIdempotencyId(): string {
  return typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function fileToDataUrl(file:File): Promise<string> {
  return new Promise((resolve,reject)=>{
    const reader=new FileReader()
    reader.onload=()=>resolve(String(reader.result||''))
    reader.onerror=()=>reject(reader.error)
    reader.readAsDataURL(file)
  })
}

function useLang() {
  const {lang,setLang}=useAppLanguage()
  return { lang, setLang, t: translations[lang] }
}

function useText(){
  const {lang}=useAppLanguage()
  return useCallback((fr:string,en:string)=>lang==='fr'?fr:en,[lang])
}

function Logo() {
  return <Link className="logo" to="/" aria-label="LIKORA"><img src="/likora-logo.png" alt="LIKORA"/></Link>
}

function LanguageSwitch({lang,setLang}:{lang:Lang,setLang:(l:Lang)=>void}) {
  return <button className="language-switch" onClick={() => setLang(lang === 'fr' ? 'en' : 'fr')}>
    <Globe2 size={16}/><span>{lang === 'fr' ? '🇫🇷 FR' : '🇬🇧 EN'}</span>
  </button>
}

function PublicHeader() {
  const {lang,setLang,t}=useLang()
  const [open,setOpen]=useState(false)
  return <header className="public-header">
    <Logo/><button className="menu-button" onClick={()=>setOpen(!open)} aria-label={open?(lang==='fr'?'Fermer le menu':'Close menu'):'Menu'} aria-expanded={open} aria-controls="public-navigation">{open?<X/>:<Menu/>}</button>
    <nav id="public-navigation" className={open?'open':''}>
      <Link to="/" onClick={()=>setOpen(false)}>{t.navHome}</Link>
      <Link to="/comment-ca-marche" onClick={()=>setOpen(false)}>{t.navHow}</Link>
      <Link to="/tarifs" onClick={()=>setOpen(false)}>{t.navPrices}</Link>
      <Link to="/creators" onClick={()=>setOpen(false)}>{t.navCreators}</Link>
      <Link to="/a-propos" onClick={()=>setOpen(false)}>{t.navAbout}</Link>
      <Link to="/contact" onClick={()=>setOpen(false)}>{t.navContact}</Link>
      <Link className="mobile-auth-link" to="/connexion" onClick={()=>setOpen(false)}>{t.login}</Link>
      <Link className="mobile-auth-link mobile-auth-signup" to="/inscription" onClick={()=>setOpen(false)}>{t.signup}</Link>
    </nav>
    <div className="header-actions"><LanguageSwitch lang={lang} setLang={setLang}/><Link className="btn ghost" to="/connexion">{t.login}</Link><Link className="btn gold" to="/inscription">{t.signup}</Link></div>
  </header>
}

function PublicFooter() {
  const text=useText()
  return <footer><div className="footer-brand"><Logo/><p>{text('Chaque like a de la valeur.','Every like has value.')}</p></div><div className="footer-links"><Link to="/a-propos">{text('À propos','About')}</Link><Link to="/comment-ca-marche">{text('Comment ça marche','How it works')}</Link><Link to="/tarifs">{text('Tarifs','Plans')}</Link><Link to="/contact">{text('Contact','Contact')}</Link><Link to="/conditions">{text('Conditions générales','Terms and Conditions')}</Link><Link to="/confidentialite">{text('Confidentialité','Privacy')}</Link></div></footer>
}

function PublicLayout({children}:{children:React.ReactNode}) {
  return <><PublicHeader/><main>{children}</main><PublicFooter/></>
}

const defaultCreatorImages=[
  'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=900&q=90',
  'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=900&q=90',
  'https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=900&q=90',
]

function useVisualSettings(){
  const [images,setImages]=useState({
    hero:defaultCreatorImages[0],
    auth:'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=1000&q=90',
    creators:defaultCreatorImages,
  })
  useEffect(()=>{
    if(!supabaseConfigured)return
    supabase.from('platform_settings').select('key,value_json').in('key',['hero_image','auth_image','creator_image_1','creator_image_2','creator_image_3']).then(({data})=>{
      if(!data?.length)return
      const values=Object.fromEntries(data.map(item=>[item.key,(item.value_json as {value:string}).value]))
      setImages({
        hero:values.hero_image||defaultCreatorImages[0],
        auth:values.auth_image||'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=1000&q=90',
        creators:[values.creator_image_1||defaultCreatorImages[0],values.creator_image_2||defaultCreatorImages[1],values.creator_image_3||defaultCreatorImages[2]],
      })
    })
  },[])
  return images
}

function Home() {
  const {t,lang}=useLang()
  const text=useText()
  const images=useVisualSettings()
  const creatorCards=lang==='fr'
    ?[['Musique & performance','Partagez vos sons et rapprochez-vous de votre public.'],['Photographie','Présentez vos images et faites vivre votre univers.'],['Vidéo & humour','Publiez vos créations et faites grandir votre communauté.']]
    :[['Music & performance','Share your music and connect with your audience.'],['Photography','Showcase your images and bring your creative world to life.'],['Video & comedy','Publish your creations and grow your community.']]
  return <PublicLayout>
    <section className="hero-section">
      <div className="hero-copy"><span className="eyebrow">{text('COMMUNAUTÉ · CRÉATION · VALEUR','COMMUNITY · CREATIVITY · VALUE')}</span><h1>{t.heroTitle}</h1><p>{t.heroSubtitle}</p><div className="hero-buttons"><Link className="btn gold" to="/inscription">{t.join}<ChevronRight size={18}/></Link><Link className="btn outline" to="/comment-ca-marche">{t.discover}</Link></div></div>
      <div className="hero-visual"><img src={images.hero} alt={text('Créatrice africaine','African creator')}/><div className="floating-card"><Heart fill="#D5AD62" color="#D5AD62"/><div><strong>25 FCFA</strong><span>{text('Valeur d’un like','Value of a like')}</span></div></div></div>
    </section>
    <section className="feature-strip"><div><strong>500 FCFA</strong><span>{text('Activation unique','One-time activation')}</span></div><div><strong>90 %</strong><span>{text('Pour les créateurs','For creators')}</span></div><div><strong>25 / 10</strong><span>{text('Likes / commentaires','Likes / comments')}</span></div></section>
    <section className="section"><div className="section-heading"><span>{text('POUR TOUS LES TALENTS','FOR EVERY TALENT')}</span><h2>{text('Votre talent mérite d’être valorisé.','Your talent deserves recognition.')}</h2></div><div className="creator-grid">{images.creators.map((src,i)=><article className="creator-card" key={src}><img src={src} alt={text('Créateur africain','African creator')}/><div><h3>{creatorCards[i][0]}</h3><p>{creatorCards[i][1]}</p></div></article>)}</div></section>
  </PublicLayout>
}

function HowItWorks() {
  const text=useText()
  const steps=[
    ['1',text('Créez votre compte','Create your account'),text('Inscrivez-vous puis finalisez l’activation de 500 FCFA.','Sign up and complete the one-time 500 FCFA account activation.')],
    ['2',text('Découvrez les créateurs','Discover creators'),text('Suivez les artistes et explorateurs de votre univers.','Follow artists and creators who match your interests.')],
    ['3',text('Publiez vos œuvres','Publish your work'),text('Passez créateur et partagez vos photos, sons, vidéos ou textes.','Become a creator and share photos, audio, videos, or text.')],
    ['4',text('Soutenez les publications','Support creators'),text('Les likes à 25 FCFA et commentaires à 10 FCFA rémunèrent les créateurs.','Likes at 25 FCFA and comments at 10 FCFA support creators.')],
  ]
  return <PublicLayout><section className="page-hero"><span className="eyebrow">{text('COMMENT ÇA MARCHE','HOW IT WORKS')}</span><h1>{text('Une communauté qui soutient les talents.','A community that supports talent.')}</h1></section><section className="steps">{steps.map(([n,h,p])=><article key={n}><span>{n}</span><h3>{h}</h3><p>{p}</p></article>)}</section></PublicLayout>
}

function Plans(){
  const navigate=useNavigate()
  const text=useText()
  const plans=[
    {name:text('Membre','Member'),badge:text('ESSENTIEL','ESSENTIAL'),price:'500',period:text('paiement unique','one-time payment'),description:text('Accédez à toute la communauté LIKORA.','Join the entire LIKORA community.'),features:[text('Compte membre actif','Active member account'),text('Suivre les créateurs','Follow creators'),text('Likes et commentaires','Likes and comments'),text('Portefeuille personnel','Personal wallet')],featured:false},
    {name:text('Créateur','Creator'),badge:text('POPULAIRE','POPULAR'),price:'2 500',period:text('par mois','per month'),description:text('Transformez votre création en revenu communautaire.','Turn your creative work into community-supported income.'),features:[text('15 publications par mois (tous formats)','15 posts per month (all formats)'),text('Statistiques détaillées','Detailed statistics'),text('Portefeuille créateur','Creator wallet'),text('Demandes de retrait','Withdrawal requests')],featured:false},
    {name:text('Créateur Plus','Creator Plus'),badge:'PREMIUM',price:'5 000',period:text('par mois','per month'),description:text('Élargissez votre influence avec davantage de possibilités.','Grow your creative reach with more opportunities.'),features:[text('Tous les avantages Créateur','All Creator plan benefits'),text('30 publications par mois (tous formats)','30 posts per month (all formats)'),text('Audience prioritaire','Priority audience'),text('Accompagnement créateur','Creator support')],featured:true},
  ]
  return <PublicLayout><section className="plans-hero"><span className="eyebrow">{text('ABONNEMENTS LIKORA','LIKORA PLANS')}</span><h1>{text('Choisissez la place qui vous ressemble.','Choose the plan that suits you.')}</h1><p>{text('Une communauté, trois expériences. Activez votre compte ou accompagnez votre talent avec une formule adaptée.','One community, three experiences. Activate your account or support your creative work with a plan that fits.')}</p></section><section className="pricing-grid">{plans.map(plan=><article className={plan.featured?'featured':''} key={plan.name}><div className="plan-top"><span>{plan.badge}</span>{plan.featured&&<Crown size={22}/>}</div><h2>{plan.name}</h2><p className="plan-description">{plan.description}</p><div className="plan-price"><strong>{plan.price}</strong><span>FCFA</span></div><p className="plan-period">{plan.period}</p><ul>{plan.features.map(feature=><li key={feature}><CheckCircle2 size={16}/>{feature}</li>)}</ul><button className="plan-button" onClick={()=>navigate('/inscription',{state:{plan:plan.featured?'creator_plus':plan.name===text('Créateur','Creator')?'creator':'member'}})}>{plan.featured?text('Choisir Créateur Plus','Choose Creator Plus'):text('Choisir le plan','Choose plan')}<ChevronRight size={17}/></button></article>)}</section><p className="pricing-note"><strong>{text('Une règle simple :','A simple rule:')}</strong> {text('les créateurs reçoivent 90 % des revenus d’interactions et LIKORA conserve 10 %. Les gains ne sont pas garantis.','creators receive 90% of interaction revenue and LIKORA retains 10%. Earnings are not guaranteed.')}</p></PublicLayout>
}

function About(){
  const text=useText()
  const values=[
    [text('La créativité','Creativity'),text('Les idées, l’expression personnelle et la richesse des talents.','Ideas, personal expression, and the diversity of talent.')],
    [text('La reconnaissance','Recognition'),text('Un travail considéré à sa juste valeur.','Work valued on its own merits.')],
    [text('L’innovation','Innovation'),text('Une expérience sociale moderne, utile et accessible.','A modern, useful, and accessible social experience.')],
    [text('La communauté','Community'),text('Des relations authentiques, respectueuses et constructives.','Authentic, respectful, and constructive relationships.')],
    [text('L’ambition','Ambition'),text('Une vision à long terme pour faire progresser les talents.','A long-term vision to help talent thrive.')],
  ]
  return <PublicLayout>
    <section className="about-hero">
      <div className="about-hero-copy">
        <span className="eyebrow">{text('À PROPOS DE LIKORA','ABOUT LIKORA')}</span>
        <h1>{text('Le talent mérite mieux que la visibilité. Il mérite de la valeur.','Talent deserves more than visibility. It deserves value.')}</h1>
        <p>{text('LIKORA donne une nouvelle dimension aux interactions numériques : les créateurs peuvent développer leur communauté, présenter leur travail et bénéficier du soutien direct de leur audience.','LIKORA gives digital interactions a new meaning: creators can grow their community, showcase their work, and receive direct support from their audience.')}</p>
      </div>
      <div className="about-hero-media">
        <img src="/about-team.jpeg" alt={text('Créateurs africains réunis autour de leurs projets','African creators working together on their projects')}/>
        <div className="about-media-caption"><strong>{text('Créer ensemble.','Creating together.')}</strong><span>{text('Une nouvelle dynamique pour les talents africains','A new movement for African talent')}</span></div>
      </div>
    </section>
    <section className="about-intro">
      <div><span className="eyebrow">{text('NOTRE HISTOIRE','OUR STORY')}</span><h2>{text('Une autre vision du réseau social.','A different vision for social media.')}</h2></div>
      <p>{text('LIKORA est née d’une volonté : repenser la place du créateur dans l’économie numérique. Derrière chaque publication se trouve une idée, un savoir-faire, une ambition et parfois le rêve de construire une véritable carrière. Internet a ouvert l’accès à l’expression, mais la visibilité ne se transforme pas toujours en opportunité.','LIKORA was created to rethink the creator’s place in the digital economy. Every post represents an idea, a skill, an ambition, and sometimes a dream of building a lasting career. The internet has opened up expression, but visibility does not always become opportunity.')}</p>
    </section>
    <section className="about-mission">
      <span className="eyebrow">{text('NOTRE MISSION','OUR MISSION')}</span>
      <h2>{text('Trois engagements pour faire grandir les talents.','Three commitments to help talent thrive.')}</h2>
      <div className="mission-grid">
        <article className="mission-card mission-one">
          <img src="https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=900&q=90" alt={text('Créatrice africaine','African creator')}/>
          <div className="mission-overlay"/>
          <div className="mission-content"><span>01</span><h3>{text('Valoriser les créateurs','Empower creators')}</h3><p>{text('Offrir aux musiciens, humoristes, vidéastes, photographes, artistes et créateurs indépendants un espace pour construire leur identité numérique.','Give musicians, comedians, filmmakers, photographers, artists, and independent creators a space to build their digital identity.')}</p><strong>{text('Découvrir leur univers','Discover their world')}</strong></div>
        </article>
        <article className="mission-card mission-two">
          <img src="https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=900&q=90" alt={text('Créateur africain soutenant sa communauté','African creator supporting their community')}/>
          <div className="mission-overlay"/>
          <div className="mission-content"><span>02</span><h3>{text('Redonner du poids au soutien','Make support matter')}</h3><p>{text('Le like à 25 FCFA et le commentaire à 10 FCFA permettent au public de soutenir concrètement les publications qu’il apprécie.','A 25 FCFA like or a 10 FCFA comment lets audiences directly support the posts they enjoy.')}</p><strong>{text('Valoriser chaque geste','Every gesture counts')}</strong></div>
        </article>
        <article className="mission-card mission-three">
          <img src="https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=900&q=90" alt={text('Créatrice africaine indépendante','Independent African creator')}/>
          <div className="mission-overlay"/>
          <div className="mission-content"><span>03</span><h3>{text('Accompagner le développement','Support growth')}</h3><p>{text('Développer progressivement des conseils, formations, conférences et stratégies pour aider les créateurs à professionnaliser leur activité.','Develop guidance, training, events, and strategies to help creators grow their work.')}</p><strong>{text('Construire demain','Build what comes next')}</strong></div>
        </article>
      </div>
    </section>
    <section className="about-audience">
      <article><span>01</span><h3>{text('Pour les créateurs','For creators')}</h3><p>{text('Publiez vos créations, développez votre audience, fidélisez votre communauté et profitez d’un système de valorisation fondé sur les interactions.','Publish your creations, grow your audience, build community, and benefit from interaction-based support.')}</p><ul><li>{text('Créateur : 2 500 FCFA / mois · 15 publications tous formats','Creator: 2,500 FCFA / month · 15 posts, all formats')}</li><li>{text('Créateur Plus : 5 000 FCFA / mois · 30 publications tous formats','Creator Plus: 5,000 FCFA / month · 30 posts, all formats')}</li></ul></article>
      <article><span>02</span><h3>{text('Pour les utilisateurs','For members')}</h3><p>{text('Découvrez de nouveaux talents, suivez les profils qui vous inspirent et soutenez les créateurs que vous appréciez dans leur parcours.','Discover new talent, follow profiles that inspire you, and support the creators you enjoy.')}</p></article>
      <article><span>03</span><h3>{text('Pour les partenaires','For partners')}</h3><p>{text('Construisons des collaborations utiles : visibilité, campagnes de communication, initiatives créatives, événements et projets communs.','Let’s build valuable partnerships through visibility, campaigns, creative initiatives, events, and joint projects.')}</p></article>
    </section>
    <section className="about-vision">
      <div><span className="eyebrow">{text('NOTRE VISION','OUR VISION')}</span><h2>{text('Construire un écosystème de talents.','Building an ecosystem for talent.')}</h2></div>
      <div className="vision-list">
        <article><strong>{text('Une plateforme sociale innovante','An innovative social platform')}</strong><p>{text('Des outils modernes pour publier, découvrir et soutenir.','Modern tools to publish, discover, and support.')}</p></article>
        <article><strong>{text('Un environnement favorable aux artistes','A supportive environment for artists')}</strong><p>{text('Davantage de possibilités pour les talents africains.','More opportunities for African talent.')}</p></article>
        <article><strong>{text('Un accompagnement structuré','Structured support')}</strong><p>{text('Formation, conseil et développement artistique.','Training, guidance, and artistic development.')}</p></article>
        <article><strong>{text('Une ambition internationale','An international ambition')}</strong><p>{text('Des bases solides pour ouvrir de nouveaux marchés.','Strong foundations for entering new markets.')}</p></article>
      </div>
    </section>
    <section className="about-values">
      <span className="eyebrow">{text('NOS VALEURS','OUR VALUES')}</span>
      <h2>{text('Ce qui guide chacune de nos décisions.','What guides every decision we make.')}</h2>
      <div>{values.map(([title,text],index)=><article key={title}><span>0{index+1}</span><h3>{title}</h3><p>{text}</p></article>)}</div>
    </section>
    <section className="about-commitment">
      <span className="eyebrow">{text('NOTRE ENGAGEMENT','OUR COMMITMENT')}</span>
      <h2>{text('La confiance se construit dans le temps.','Trust is built over time.')}</h2>
      <p>{text('Nous voulons construire LIKORA autour de principes clairs : transparence des tarifs, lisibilité des règles, suivi des opérations financières, respect des utilisateurs et amélioration continue de la sécurité.','We are building LIKORA around clear principles: transparent pricing, clear rules, traceable financial operations, respect for users, and continuously improving security.')}</p>
    </section>
    <section className="about-closing">
      <div><span className="eyebrow">{text('L’AVENIR COMMENCE AVEC VOUS','THE FUTURE STARTS WITH YOU')}</span><h2>{text('Le talent mérite d’être vu. Il mérite d’être soutenu.','Talent deserves to be seen. It deserves support.')}</h2><p>{text('Créez, partagez, soutenez et construisons ensemble la suite de LIKORA.','Create, share, support, and help shape what comes next for LIKORA.')}</p></div>
      <Link className="btn gold" to="/inscription">{text('Rejoindre le mouvement','Join the movement')} <ChevronRight size={17}/></Link>
    </section>
  </PublicLayout>
}

function Contact(){
  const text=useText()
  const [sent,setSent]=useState(false); const [sending,setSending]=useState(false); const [errors,setErrors]=useState<Record<string,string>>({})
  const [whatsapp,setWhatsapp]=useState(import.meta.env.VITE_WHATSAPP_NUMBER||'05 325 93 84')
  useEffect(()=>{
    if(!supabaseConfigured)return
    supabase.from('platform_settings').select('value_json').eq('key','whatsapp_number').maybeSingle().then(({data})=>{
      const value=(data?.value_json as {value?:string}|null)?.value
      if(value)setWhatsapp(value)
    })
  },[])
  async function submit(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault(); const data=new FormData(e.currentTarget); const values=Object.fromEntries(data)
    const next:Record<string,string>={}
    if(!String(values.name).trim())next.name=text('Votre nom est requis.','Your name is required.')
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(values.email)))next.email=text('Une adresse e-mail valide est requise.','Enter a valid email address.')
    if(!String(values.subject).trim())next.subject=text('Le sujet est requis.','A subject is required.')
    if(String(values.message).length<10)next.message=text('Votre message doit contenir au moins 10 caractères.','Your message must contain at least 10 characters.')
    setErrors(next); if(Object.keys(next).length)return
    if(!supabaseConfigured){setErrors({submit:text('Le formulaire de contact est temporairement indisponible.','The contact form is temporarily unavailable.')});return}
    setSending(true)
    const {error}=await supabase.from('contact_messages').insert({full_name:values.name,email:values.email,subject:values.subject,message:values.message})
    setSending(false)
    if(error){setErrors({submit:error.message});return}
    setSent(true)
  }
  const whatsappDigits=whatsapp.replace(/\D/g,'')
  const whatsappLink=`https://wa.me/${whatsappDigits.startsWith('242')?whatsappDigits:'242'+whatsappDigits.replace(/^0/,'')}`
  return <PublicLayout><section className="contact-grid"><div><span className="eyebrow">{text('NOUS CONTACTER','CONTACT US')}</span><h1>{text('Parlons ensemble.','Let’s talk.')}</h1><p>{text('Une question, une proposition ou besoin d’aide ? Notre équipe vous répond.','Have a question, proposal, or need help? Our team is here to help.')}</p><a className="contact-email" href="mailto:contact@likora.site">contact@likora.site</a><a className="whatsapp-cta" href={whatsappLink} target="_blank" rel="noreferrer"><span className="whatsapp-icon">WA</span><span><strong>{text('Discuter avec notre équipe','Chat with our team')}</strong><small>{text('WhatsApp · Réponse directe','WhatsApp · Direct response')}</small></span><ChevronRight size={18}/></a></div><form className="contact-form" onSubmit={submit}>{sent?<div className="success-state"><CheckCircle2/><h3>{text('Message envoyé','Message sent')}</h3><p>{text('Nous avons bien reçu votre demande.','We have received your message.')}</p></div>:<><label>{text('Nom complet','Full name')}<input name="name" />{errors.name&&<small>{errors.name}</small>}</label><label>{text('Adresse e-mail','Email address')}<input name="email" type="email"/>{errors.email&&<small>{errors.email}</small>}</label><label>{text('Sujet','Subject')}<input name="subject"/>{errors.subject&&<small>{errors.subject}</small>}</label><label>{text('Message','Message')}<textarea name="message" rows={5}/>{errors.message&&<small>{errors.message}</small>}</label>{errors.submit&&<div className="form-error" role="alert">{errors.submit}</div>}<button className="btn gold" disabled={sending}>{sending?text('Envoi en cours...','Sending...'): <>{text('Envoyer','Send')} <Send size={16}/></>}</button></>}</form></section></PublicLayout>
}

function Legal({kind}:{kind:'terms'|'privacy'}) {
  const {lang,setLang}=useAppLanguage()
  const terms=[
    'Présentation de LIKORA','Objet des conditions','Conditions d’accès et d’inscription','Création et gestion des comptes','Frais de création de compte','Abonnements créateurs','Fonctionnement des likes et commentaires payants','Répartition des revenus','Portefeuilles et transactions','Paiements manuels au lancement','Retraits et conditions de validation','Obligations des utilisateurs','Droits sur les contenus publiés','Contenus interdits','Modération et signalement','Suspension et suppression des comptes','Responsabilité de la plateforme','Protection des utilisateurs','Modification des conditions','Réclamations et règlement des litiges','Droit applicable et juridiction compétente'
  ]
  const privacy=['Identité du responsable du traitement','Données collectées','Informations de compte','Données de profil','Données de connexion et d’utilisation','Informations liées aux transactions','Justificatifs de paiement','Messages envoyés au support','Finalités de collecte','Conservation des données','Mesures de sécurité','Accès aux données','Partage avec les prestataires techniques','Transferts éventuels de données','Droits des utilisateurs','Gestion des cookies','Suppression du compte','Contact relatif à la confidentialité']
  const termsEn=[
    'Presentation of LIKORA','Purpose of these terms','Access and registration conditions','Account creation and management','Account creation fees','Creator subscriptions','Paid likes and comments','Revenue distribution','Wallets and transactions','Manual payments at launch','Withdrawals and validation conditions','User obligations','Rights to published content','Prohibited content','Moderation and reporting','Suspension and account deletion','Platform liability','User protection','Changes to these terms','Claims and dispute resolution','Applicable law and jurisdiction'
  ]
  const privacyEn=[
    'Data controller identity','Data collected','Account information','Profile data','Connection and usage data','Transaction information','Payment receipts','Support messages','Collection purposes','Data retention','Security measures','Data access','Technical provider sharing','Possible data transfers','User rights','Cookie management','Account deletion','Privacy contact'
  ]
  const frenchItems=kind==='terms'?terms:privacy
  const englishItems=kind==='terms'?termsEn:privacyEn
  const items=lang==='fr'?frenchItems:englishItems
  const title=lang==='fr'
    ?(kind==='terms'?'Conditions générales d’utilisation':'Politique de confidentialité')
    :(kind==='terms'?'Terms and Conditions':'Privacy Policy')
  const eyebrow=lang==='fr'
    ?(kind==='terms'?'CONDITIONS GÉNÉRALES':'POLITIQUE DE CONFIDENTIALITÉ')
    :(kind==='terms'?'TERMS AND CONDITIONS':'PRIVACY POLICY')
  const description=lang==='fr'
    ?'Cette rubrique décrit les règles applicables à ce traitement sur LIKORA. Les utilisateurs sont invités à consulter régulièrement les versions en vigueur en français et en anglais.'
    :'This section describes the rules applicable to this treatment on LIKORA. Users should regularly review the French and English versions in effect.'
  return <PublicLayout><article className="legal"><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><div className="bilingual"><button className={lang==='fr'?'active':''} onClick={()=>setLang('fr')} type="button">🇫🇷 FR</button><button className={lang==='en'?'active':''} onClick={()=>setLang('en')} type="button">🇬🇧 EN</button></div>{items.map((item,i)=><section key={item}><h2>{i+1}. {item}</h2><p>{description}</p></section>)}</article></PublicLayout>
}

function AuthPage({mode}:{mode:'login'|'signup'}) {
  const text=useText()
  const [loading,setLoading]=useState(false)
  const [error,setError]=useState('')
  const [info,setInfo]=useState('')
  const [showPassword,setShowPassword]=useState(false)
  const [showConfirmation,setShowConfirmation]=useState(false)
  const navigate=useNavigate()
  const location=useLocation()
  const [paymentOpen,setPaymentOpen]=useState(false)
  const [paymentResult,setPaymentResult]=useState<{kind:'account_activation'|'creator_subscription'|'creator_plus_subscription';amount:number}|null>(null)
  const chosenPlan=(location.state as {plan?:'member'|'creator'|'creator_plus'}|null)?.plan||'member'
  const isAdminLogin=mode==='login'&&location.pathname==='/admin/connexion'
  function onSubmit(e:React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data=new FormData(e.currentTarget)
    const password=String(data.get('password'))
    if(mode==='signup'){
      const confirmation=String(data.get('password_confirmation'))
      if(password!==confirmation){setError(text('Les deux mots de passe ne correspondent pas.','The passwords do not match.'));return}
    }
    if(!supabaseConfigured){
      setError(text('Configurez VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY pour activer l’authentification.','Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to enable authentication.'))
      return
    }
    setLoading(true);setError('');setInfo('')
    const email=String(data.get('email'))
    ;(async()=>{
      const result= mode==='login'
        ? await supabase.auth.signInWithPassword({email,password})
        : await supabase.auth.signUp({email,password,options:{data:{full_name:data.get('name'),plan:chosenPlan}}})
      if(result.error){setError(result.error.message);setLoading(false)}
      else if(mode==='signup'){
        setLoading(false)
        if(!result.data.session){
          setInfo(text('Compte créé. Confirmez votre adresse e-mail, puis connectez-vous pour envoyer votre justificatif de paiement.','Account created. Verify your email address, then sign in to submit your payment receipt.'))
          return
        }
        setPaymentResult(chosenPlan==='creator_plus'?{kind:'creator_plus_subscription',amount:5000}:chosenPlan==='creator'?{kind:'creator_subscription',amount:2500}:{kind:'account_activation',amount:500})
        setPaymentOpen(true)
      }
      else if(isAdminLogin){setLoading(false);navigate('/admin')}
      else{
        const userId=result.data.user?.id
        if(!userId){setLoading(false);setError(text('La connexion a réussi, mais le profil utilisateur est introuvable.','Sign-in succeeded, but the user profile could not be identified.'));return}
        const {data:roleRow,error:roleError}=await supabase.from('user_roles').select('role').eq('user_id',userId).maybeSingle()
        if(roleError){setLoading(false);setError(`${text('Impossible de déterminer votre espace','Could not determine your account area')}: ${roleError.message}`);return}
        let destination='/app'
        if(roleRow?.role==='creator'){
          const {data:subscription,error:subscriptionError}=await supabase.from('creator_subscriptions').select('plan_id').eq('user_id',userId).eq('status','active').gt('ends_at',new Date().toISOString()).order('ends_at',{ascending:false}).limit(1).maybeSingle()
          if(subscriptionError){setLoading(false);setError(`${text('Impossible de vérifier votre abonnement','Could not verify your subscription')}: ${subscriptionError.message}`);return}
          if(subscription)destination=subscription.plan_id==='creator_plus'?'/creator-plus':'/creator'
        }
        setLoading(false)
        navigate(destination,{replace:true})
      }
    })()
  }
  const visualImage=mode==='login'?'/auth-login.jpeg':'/auth-signup.jpeg'
  return <section className={`auth-layout ${mode}`}>
    <div className="auth-visual">
      <img src={visualImage} alt={mode==='login'?text('Créateur africain se connectant à LIKORA','African creator logging in to LIKORA'):text('Communauté africaine créative rejoignant LIKORA','African creative community joining LIKORA')}/>
      <div className="auth-visual-overlay"/>
      <div className="auth-visual-content">
        <span>{mode==='login'?text('BIENVENUE SUR LIKORA','WELCOME TO LIKORA'):text('CRÉONS ENSEMBLE','LET’S CREATE TOGETHER')}</span>
        <blockquote>{mode==='login'?text('Chaque talent mérite d’être reconnu. Chaque like peut avoir de la valeur.','Every talent deserves recognition. Every like can have value.'):text('Votre talent mérite une communauté. Votre communauté peut lui donner de la valeur.','Your talent deserves a community. Your community can give it value.')}</blockquote>
        <div className="auth-proof"><strong>90 %</strong><span>{text('des revenus d’interactions sont attribués aux créateurs éligibles','of interaction revenue goes to eligible creators')}</span></div>
      </div>
    </div>
    <form className="auth-form" onSubmit={onSubmit}>
      <Link className="auth-brand" to="/"><img src="/likora-logo.png" alt="LIKORA"/></Link>
      <span className="eyebrow">{isAdminLogin?text('ACCÈS ADMINISTRATEUR','ADMIN SIGN-IN'):mode==='login'?text('CONTENT DE VOUS RETROUVER','WELCOME BACK'):text('REJOINDRE LA COMMUNAUTÉ','JOIN THE COMMUNITY')}</span>
      <h1>{isAdminLogin?text('Connexion administrateur','Administrator sign-in'):mode==='login'?text('Connexion','Sign in'):text('Créer votre compte','Create your account')}</h1>
      <p className="auth-lead">{isAdminLogin?text('Connectez-vous avec votre compte LIKORA administrateur.','Sign in with your LIKORA administrator account.'):mode==='login'?text('Accédez à vos créations, vos soutiens et votre communauté.','Access your creations, supporters, and community.'):text('Publiez, partagez, soutenez et faites grandir les talents qui vous inspirent.','Publish, share, support, and help the talent that inspires you grow.')}</p>
      {mode==='signup'&&<label>{text('Nom complet','Full name')}<input name="name" required placeholder={text('Votre nom complet','Your full name')}/></label>}
      <label>{text('Adresse e-mail','Email address')}<input name="email" type="email" required placeholder="name@example.com"/></label>
      <label>
        <span>{text('Mot de passe','Password')}</span>
        <div className="password-field">
          <input name="password" type={showPassword?'text':'password'} minLength={6} required placeholder={text('Minimum 6 caractères','At least 6 characters')}/>
          <button type="button" onClick={()=>setShowPassword(value=>!value)} aria-label={showPassword?text('Masquer le mot de passe','Hide password'):text('Afficher le mot de passe','Show password')}>
            {showPassword?<EyeOff size={19}/>:<Eye size={19}/>}
          </button>
        </div>
      </label>
      {mode==='signup'&&<label>
        <span>{text('Confirmer le mot de passe','Confirm password')}</span>
        <div className="password-field">
          <input name="password_confirmation" type={showConfirmation?'text':'password'} minLength={6} required placeholder={text('Répétez votre mot de passe','Re-enter your password')}/>
          <button type="button" onClick={()=>setShowConfirmation(value=>!value)} aria-label={showConfirmation?text('Masquer la confirmation','Hide confirmation'):text('Afficher la confirmation','Show confirmation')}>
            {showConfirmation?<EyeOff size={19}/>:<Eye size={19}/>}
          </button>
        </div>
      </label>}
      {info&&<p className="auth-lead" role="status">{info} <Link to="/connexion">{text('Se connecter','Sign in')}</Link></p>}
      {error&&<div className="form-error">{error}</div>}
      <button className="btn gold" disabled={loading}>{loading?text('Veuillez patienter...','Please wait...'):isAdminLogin?text('Se connecter à l’administration','Sign in to admin'):mode==='login'?text('Se connecter','Sign in'):text('Créer mon compte','Create account')}<ChevronRight size={17}/></button>
      <p className="auth-switch">{isAdminLogin?<>{text('Retour à la','Back to')} <Link to="/connexion">{text('connexion utilisateur','member sign-in')}</Link></>:mode==='login'?<>{text('Nouveau sur LIKORA ?','New to LIKORA?')} <Link to="/inscription">{text('Créer un compte','Create an account')}</Link></>:<>{text('Déjà membre ?','Already a member?')} <Link to="/connexion">{text('Se connecter','Sign in')}</Link></>}</p>
    </form>
    {paymentOpen&&paymentResult&&<ManualPaymentModal kind={paymentResult.kind} amount={paymentResult.amount} onClose={()=>setPaymentOpen(false)} onSubmitted={()=>navigate(chosenPlan==='creator_plus'?'/creator-plus':chosenPlan==='creator'?'/creator':'/app')}/>}
  </section>
}

function ManualPaymentModal({kind,amount,onClose,onSubmitted,onRequestCreated}:{kind:'account_activation'|'creator_subscription'|'creator_plus_subscription';amount:number;onClose:()=>void;onSubmitted:()=>void;onRequestCreated?:(requestId:string)=>void}){
  const text=useText()
  const [provider,setProvider]=useState<'MTN'|'AIRTEL'>('MTN')
  const [numbers,setNumbers]=useState({MTN:'06 587 80 29',AIRTEL:'05 325 93 84'})
  const [file,setFile]=useState<File|null>(null)
  const [preview,setPreview]=useState('')
  const [submitting,setSubmitting]=useState(false)
  const [error,setError]=useState('')
  const [submitted,setSubmitted]=useState(false)
  const [requestId,setRequestId]=useState<string|null>(null)
  const [validationStatus,setValidationStatus]=useState<'pending'|'validated'|'rejected'|null>(null)
  const onSubmittedRef=useRef(onSubmitted)
  useEffect(()=>{onSubmittedRef.current=onSubmitted},[onSubmitted])
  useEffect(()=>{
    if(!supabaseConfigured)return
    supabase.from('platform_settings').select('key,value_json').in('key',['mtn_number','airtel_number']).then(({data})=>{
      const values=Object.fromEntries((data||[]).map(row=>[row.key,(row.value_json as {value:string}).value]))
      setNumbers({MTN:values.mtn_number||'06 587 80 29',AIRTEL:values.airtel_number||'05 325 93 84'})
    })
  },[])
  useEffect(()=>{
    if(!file){setPreview('');return}
    const url=URL.createObjectURL(file);setPreview(url)
    return ()=>URL.revokeObjectURL(url)
  },[file])
  useEffect(()=>{
    if(!requestId||!supabaseConfigured)return
    let timer: number | undefined
    const check=async()=>{
      const {data,error}=await supabase.from('payment_requests').select('status,rejection_reason').eq('id',requestId).maybeSingle()
      if(error){setError(`${text('Impossible de vérifier l’état du paiement','Could not check payment status')}: ${error.message}`);return}
      if(!data)return
      setValidationStatus(data.status as 'pending'|'validated'|'rejected')
      if(data.status==='validated'){
        window.clearInterval(timer)
        onSubmittedRef.current()
      }
      if(data.status==='rejected'){
        window.clearInterval(timer)
        setError(data.rejection_reason||text('Votre paiement a été refusé après vérification.','Your payment was rejected after review.'))
      }
    }
    check()
    timer=window.setInterval(check,3000)
    return ()=>window.clearInterval(timer)
  },[requestId,text])
  async function copyNumber(){
    await navigator.clipboard?.writeText(numbers[provider].replace(/\s/g,''))
  }
  async function submit(){
    if(!file){setError(text('Ajoutez la capture du reçu.','Add a screenshot of your receipt.'));return}
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5242880){setError(text('JPG, PNG ou WEBP accepté, 5 Mo maximum.','JPG, PNG, or WEBP up to 5 MB accepted.'));return}
    setError('');setSubmitting(true)
    if(!supabaseConfigured){setError(text('Le paiement est indisponible : la connexion à Supabase n’est pas configurée.','Payment submission is unavailable because Supabase is not configured.'));setSubmitting(false);return}
    const {data:{user}}=await supabase.auth.getUser()
    if(!user){setError(text('Vérifiez votre adresse e-mail puis connectez-vous pour téléverser le reçu. Votre inscription est conservée.','Verify your email address and sign in to upload the receipt. Your registration has been saved.'));setSubmitting(false);return}
    const requestId=crypto.randomUUID()
    const path=`payment-requests/${user.id}/${kind}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,'_')}`
    const upload=await supabase.storage.from('payment-proofs').upload(path,file,{contentType:file.type})
    if(upload.error){setError(upload.error.message);setSubmitting(false);return}
    const amountMillieme=amount*1000
    const {error:insertError}=await supabase.from('payment_requests').insert({
      id:requestId,user_id:user.id,kind,amount:amountMillieme,provider,
      proof_path:path,status:'pending',
      idempotency_key:newIdempotencyId(),
    })
    setSubmitting(false)
    if(insertError){setError(insertError.message);return}
    setRequestId(requestId)
    onRequestCreated?.(requestId)
    setSubmitted(true)
  }
  const title=kind==='account_activation'?text('Activez votre compte LIKORA','Activate your LIKORA account'):kind==='creator_subscription'?text('Abonnement Créateur','Creator subscription'):text('Abonnement Créateur Plus','Creator Plus subscription')
  return <div className="manual-payment-modal" role="dialog" aria-modal="true">
    <button className="manual-payment-backdrop" aria-label="Fermer" onClick={onClose}/>
    <article>
      <button className="modal-close" onClick={onClose}><X/></button>
      {submitted?<div className="manual-payment-success"><CheckCircle2/><h2>{validationStatus==='rejected'?text('Paiement refusé','Payment rejected'):text('Demande soumise','Request submitted')}</h2><p>{validationStatus==='rejected'?(error||text('Votre paiement a été refusé après vérification.','Your payment was rejected after review.')):text('Votre paiement est en attente de vérification par l’administrateur. La page ne s’ouvrira qu’après validation.','Your payment is awaiting administrator approval. Access will be granted once it is approved.')}</p>{error&&validationStatus!=='rejected'&&<div className="form-error" role="status">{error}</div>}{validationStatus!=='rejected'&&<small className="manual-validation-delay">{text('Contrôle automatique toutes les quelques secondes · jusqu’à 1 heure','Automatically checked every few seconds · up to 1 hour')}</small>}</div>:<>
        <span className="eyebrow">{text('PAIEMENT MANUEL','MANUAL PAYMENT')}</span><h2>{title}</h2>
        <p className="manual-payment-lead">{text('Effectuez le transfert, téléversez le reçu et attendez la validation de notre équipe.','Make the transfer, upload your receipt, and wait for our team to approve it.')}</p>
        <div className="manual-provider-switch"><button className={provider==='MTN'?'active':''} onClick={()=>setProvider('MTN')}>MTN Mobile Money</button><button className={provider==='AIRTEL'?'active':''} onClick={()=>setProvider('AIRTEL')}>Airtel Money</button></div>
        <div className="manual-payment-number"><div><span>{text('Numéro à payer','Payment number')}</span><strong>{numbers[provider]}</strong></div><button onClick={copyNumber}><Copy size={16}/>{text('Copier','Copy')}</button></div>
        <div className="manual-payment-amount"><span>{text('Montant à transférer','Amount to transfer')}</span><strong>{amount.toLocaleString('fr-FR')} FCFA</strong></div>
        <label className="manual-payment-proof">{preview?<img src={preview} alt={text('Aperçu du reçu','Receipt preview')}/>:<><Upload/><span>{text('Ajoutez la capture du reçu','Upload a screenshot of your receipt')}</span><small>{text('JPG, PNG ou WEBP · 5 Mo','JPG, PNG, or WEBP · 5 MB')}</small></>}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={event=>setFile(event.target.files?.[0]||null)}/></label>
        {error&&<div className="form-error">{error}</div>}
        <button className="likora-primary manual-submit" disabled={submitting} onClick={submit}>{submitting?text('Soumission...','Submitting...'):text('Soumettre ma demande','Submit my request')}</button>
        <small className="manual-validation-delay">{text('Validation possible sous 1 heure après vérification.','Approval may take up to 1 hour after review.')}</small>
      </>}
    </article>
  </div>
}

function PaymentPage(){
  const text=useText()
  const [provider,setProvider]=useState<'MTN'|'AIRTEL'|null>(null)
  const [file,setFile]=useState<File|null>(null)
  const [submitted,setSubmitted]=useState(false)
  const [uploading,setUploading]=useState(false)
  const [error,setError]=useState('')
  const preview=useMemo(()=>file?URL.createObjectURL(file):'',[file])
  useEffect(()=>()=>{if(preview)URL.revokeObjectURL(preview)},[preview])
  async function submit(){
    if(!provider||!file){setError(text('Sélectionnez un moyen de paiement et ajoutez votre capture du reçu.','Choose a payment method and upload a screenshot of your receipt.'));return}
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5*1024*1024){setError(text('Format JPG, PNG ou WEBP accepté, 5 Mo maximum.','JPG, PNG, or WEBP up to 5 MB accepted.'));return}
    if(!supabaseConfigured){setError(text('Le paiement est indisponible : la connexion à Supabase n’est pas configurée.','Payment submission is unavailable because Supabase is not configured.'));return}
    setError('');setUploading(true)
    const {data:{user}}=await supabase.auth.getUser()
    if(!user){setError(text('Veuillez vous connecter avant de soumettre le paiement.','Sign in before submitting your payment.'));setUploading(false);return}
    const path=`account-activation/${user.id}/${Date.now()}-${file.name}`
    const upload=await supabase.storage.from('payment-proofs').upload(path,file,{contentType:file.type})
    if(upload.error){setError(upload.error.message);setUploading(false);return}
    const {error:dbError}=await supabase.from('payment_requests').insert({
      user_id:user.id,
      kind:'account_activation',
      amount:500000,
      provider,
      proof_path:path,
      status:'pending',
      idempotency_key:newIdempotencyId(),
    })
    if(dbError){setError(dbError.message);setUploading(false);return}
    setUploading(false);setSubmitted(true)
  }
  async function copy(value:string){await navigator.clipboard?.writeText(value)}
  return <PublicLayout>{submitted?<section className="payment-success"><CheckCircle2/><h1>{text('Demande soumise','Request submitted')}</h1><p>{text('Votre paiement de 500 FCFA est en attente de vérification. Votre compte sera activé après validation par notre équipe.','Your 500 FCFA payment is awaiting review. Your account will be activated once our team approves it.')}</p><Link className="btn gold" to="/connexion">{text('Continuer','Continue')}</Link></section>:<section className="payment-page">
    <div className="payment-heading"><span className="eyebrow">{text('PAIEMENT UNIQUE','ONE-TIME PAYMENT')}</span><h1>{text('Activez votre compte LIKORA','Activate your LIKORA account')}</h1><p>{text('Pour rejoindre la communauté LIKORA, des frais uniques de 500 FCFA sont demandés lors de la création de votre compte utilisateur.','A one-time 500 FCFA fee is required to activate your member account and join the LIKORA community.')}</p><p>{text('Le paiement s’effectue actuellement par transfert Mobile Money manuel. Après avoir effectué votre transfert, prenez une capture d’écran du reçu, revenez sur cette page, téléversez votre image et soumettez votre demande de validation.','Payments are currently made by manual Mobile Money transfer. After transferring the funds, take a screenshot of the receipt, upload it here, and submit your request for approval.')}</p></div>
    <div className="payment-grid"><article className={`payment-card ${provider==='MTN'?'selected':''}`} onClick={()=>setProvider('MTN')}><div className="provider-logo mtn">MTN</div><h3>MTN Mobile Money</h3><strong>06 587 80 29</strong><button className="copy-btn" onClick={(e)=>{e.stopPropagation();copy('065878029')}}><Copy size={15}/> {text('Copier le numéro','Copy number')}</button></article><article className={`payment-card ${provider==='AIRTEL'?'selected':''}`} onClick={()=>setProvider('AIRTEL')}><div className="provider-logo airtel">AIRTEL</div><h3>Airtel Money</h3><strong>05 325 93 84</strong><button className="copy-btn" onClick={(e)=>{e.stopPropagation();copy('053259384')}}><Copy size={15}/> {text('Copier le numéro','Copy number')}</button></article></div>
    {provider&&<div className="selection-banner">{text('Moyen choisi :','Selected method:')} <strong>{provider==='MTN'?'MTN Mobile Money':'Airtel Money'}</strong> · {text('Montant à transférer :','Amount to transfer:')} <strong>500 FCFA</strong></div>}
    <div className="payment-instructions"><h3>{text('COMMENT FINALISER VOTRE PAIEMENT ?','HOW TO COMPLETE YOUR PAYMENT')}</h3><ol><li>{text('Choisissez MTN Mobile Money ou Airtel Money.','Choose MTN Mobile Money or Airtel Money.')}</li><li>{text('Copiez le numéro correspondant.','Copy the corresponding number.')}</li><li>{text('Effectuez un transfert manuel de 500 FCFA.','Make a manual transfer of 500 FCFA.')}</li><li>{text('Faites une capture d’écran du reçu de paiement.','Take a screenshot of the payment receipt.')}</li><li>{text('Revenez sur LIKORA.','Return to LIKORA.')}</li><li>{text('Téléversez la capture d’écran.','Upload the screenshot.')}</li><li>{text('Cliquez sur « Soumettre ma demande ».','Click “Submit my request”.')}</li></ol></div>
    <div className="upload-box">{preview?<div className="preview"><img src={preview} alt={text('Aperçu du reçu','Receipt preview')}/><button className="btn outline" onClick={()=>setFile(null)}>{text('Remplacer l’image','Replace image')}</button></div>:<label><Upload/><strong>{text('Ajouter la capture du reçu','Upload receipt screenshot')}</strong><span>{text('JPG, PNG ou WEBP · 5 Mo maximum','JPG, PNG, or WEBP · 5 MB maximum')}</span><input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setFile(e.target.files?.[0]||null)}/></label>}</div>
    {error&&<div className="form-error">{error}</div>}<button className="btn gold submit-payment" onClick={submit} disabled={uploading}>{uploading?text('Soumission en cours...','Submitting...'):text('Soumettre ma demande','Submit my request')}</button><div className="automation-note"><strong>{text('Une nouvelle expérience de paiement arrive bientôt !','A new payment experience is coming soon!')}</strong><p>{text('Pour le lancement de LIKORA, les transactions sont vérifiées manuellement par notre équipe afin de garantir un suivi sécurisé. Nous travaillons à la mise en place progressive d’un système de paiement automatique.','At launch, LIKORA payments are reviewed manually by our team to ensure secure processing. We are working toward introducing automated payments.')}</p></div>
  </section>}</PublicLayout>
}

function AppShell({admin=false,creator=false,creatorPlus=false,content}:{admin?:boolean,creator?:boolean,creatorPlus?:boolean;content?:React.ReactNode}) {
  const text=useText()
  const navigate=useNavigate()
  const location=useLocation()
  const [shellAvatar,setShellAvatar]=useState('')
  const [shellName,setShellName]=useState('')
  useEffect(()=>{
    const localAvatar=localStorage.getItem('likora_local_avatar')
    if(localAvatar)setShellAvatar(localAvatar)
    const creatorAvatarKey=Object.keys(localStorage).find(key=>key.startsWith('likora_avatar_'))
    if(creatorAvatarKey){const creatorAvatar=localStorage.getItem(creatorAvatarKey);if(creatorAvatar)setShellAvatar(creatorAvatar)}
    const handleAvatarChange=(event:Event)=>{
      const detail=(event as CustomEvent<{url?:string}>).detail
      if(detail?.url)setShellAvatar(detail.url)
    }
    window.addEventListener('likora-avatar-change',handleAvatarChange)
    if(!supabaseConfigured)return ()=>window.removeEventListener('likora-avatar-change',handleAvatarChange)
    supabase.auth.getUser().then(({data})=>{
      if(!data.user)return
      const channel=supabase.channel(`profile-avatar:${data.user.id}`).on('postgres_changes',{event:'UPDATE',schema:'public',table:'profiles',filter:`id=eq.${data.user.id}`},payload=>{
        const profile=payload.new as {full_name?:string;avatar_url?:string}
        setShellName(profile.full_name||'')
        setShellAvatar(profile.avatar_url||'')
      }).subscribe()
      supabase.from('profiles').select('full_name,avatar_url').eq('id',data.user.id).maybeSingle().then(({data:profile})=>{
        if(profile){setShellName(profile.full_name||'');setShellAvatar(profile.avatar_url||'')}
      })
      return ()=>{void supabase.removeChannel(channel)}
    })
  },[])
  const items=admin?[
    ['/admin',text('Vue générale','Overview'),LayoutDashboard],['/admin/users',text('Utilisateurs','Users'),Users],['/admin/creators',text('Créateurs','Creators'),UserRoundCheck],['/admin/posts',text('Publications','Posts'),Clapperboard],['/admin/subscriptions',text('Abonnements','Subscriptions'),Crown],['/admin/payments',text('Paiements','Payments'),CreditCard],['/admin/recharges',text('Recharges','Top-ups'),Wallet],['/admin/activations',text('Validation des comptes','Account approvals'),UserRoundCheck],['/admin/withdrawals',text('Retraits','Withdrawals'),Banknote],['/admin/transactions',text('Transactions','Transactions'),ReceiptText],['/admin/reports',text('Signalements','Reports'),ShieldAlert],['/admin/moderation',text('Modération','Moderation'),ShieldCheck],['/admin/messages',text('Messages de contact','Contact messages'),Mail],['/admin/stats',text('Statistiques','Statistics'),BarChart3],['/admin/settings',text('Paramètres','Settings'),Settings]
  ]:(creator||creatorPlus)?[
    [`/${creatorPlus?'creator-plus':'creator'}`,text('Tableau de bord','Dashboard'),LayoutDashboard],
    [`/${creatorPlus?'creator-plus':'creator'}/publish`,text('Publier','Publish'),PlusSquare],
    [`/${creatorPlus?'creator-plus':'creator'}/posts`,text('Mes publications','My posts'),Clapperboard],
    [`/${creatorPlus?'creator-plus':'creator'}/stats`,text('Statistiques','Statistics'),BarChart3],
    [`/${creatorPlus?'creator-plus':'creator'}/revenue`,text('Revenus','Earnings'),Coins],
    [`/${creatorPlus?'creator-plus':'creator'}/wallet`,text('Portefeuille','Wallet'),Wallet],
    [`/${creatorPlus?'creator-plus':'creator'}/withdrawals`,text('Retraits','Withdrawals'),Banknote],
    [`/${creatorPlus?'creator-plus':'creator'}/subscription`,text('Abonnement','Subscription'),Crown],
    [`/${creatorPlus?'creator-plus':'creator'}/community`,text('Communauté','Community'),Users],
    [`/${creatorPlus?'creator-plus':'creator'}/settings`,text('Paramètres','Settings'),Settings]
  ]:[
    ['/app',text('Accueil','Home'),House],['/app/explore',text('Explorer','Explore'),Compass],['/app/search',text('Recherche','Search'),Search],['/app/notifications',text('Notifications','Notifications'),Bell],['/app/messages',text('Messages','Messages'),MessageCircle],['/app/following',text('Abonnements suivis','Following'),Users],['/app/wallet',text('Portefeuille','Wallet'),Wallet],['/app/history',text('Historique','History'),ReceiptText],['/app/profile',text('Mon profil','My profile'),UserRound],['/app/settings',text('Paramètres','Settings'),Settings],['/app/help',text('Aide','Help'),CircleHelp]
  ]
  async function logout(){if(supabaseConfigured)await supabase.auth.signOut();navigate('/')}
  return <div className={`app-shell ${admin?'admin-shell':''} ${(creator||creatorPlus)?'creator-shell':''}`}><aside><Logo/><nav>{items.map(([to,label,Icon])=>{const IconCmp=Icon as typeof House;const active=location.pathname===to;return <Link className={active?'active':''} key={String(to)} to={String(to)} title={String(label)} aria-label={String(label)}><IconCmp size={19}/><span>{String(label)}</span></Link>})}</nav><button className="logout" onClick={logout} title={text('Déconnexion','Sign out')} aria-label={text('Déconnexion','Sign out')}><LogOut size={19}/><span>{text('Déconnexion','Sign out')}</span></button></aside><main className="app-main"><header className="app-header"><div><strong>{admin?(shellName||text('Administration','Administration')):(creator||creatorPlus)?text('Espace créateur','Creator space'):text('Bonjour','Hello')}</strong><span>{admin?'LIKORA':(creator||creatorPlus)?text('Pilotez vos créations','Manage your creations'):text('Votre communauté vous attend','Your community is waiting')}</span></div><button className="avatar" aria-label={text('Profil','Profile')}>{shellAvatar?<img src={shellAvatar} alt={text('Photo de profil','Profile photo')} onError={event=>{event.currentTarget.style.display='none'}}/>:<UserRound/>}</button></header><div className="app-content">{content??<FeedArea admin={admin} creator={creator||creatorPlus} creatorPlus={creatorPlus}/>}</div></main></div>
}

type FeedPost={
  id:string
  creator_id:string
  creator_name:string|null
  creator_avatar_url:string|null
  content_type:'text'|'photo'|'video'|'music'
  title:string|null
  body:string|null
  category:string|null
  created_at:string
  storage_path:string|null
  mime_type:string|null
  likes_count:number
  comments_count:number
  liked_by_me:boolean
}

type FeedComment={
  comment_id:string
  user_id:string
  author_name:string|null
  author_avatar_url:string|null
  body:string
  created_at:string
}

function FeedArea({admin=false,creator=false,creatorPlus=false}:{admin?:boolean,creator?:boolean,creatorPlus?:boolean}) {
  const text=useText()
  const {lang}=useAppLanguage()
  const location=useLocation()
  const navigate=useNavigate()
  const visualImages=useVisualSettings()
  const [posts,setPosts]=useState<FeedPost[]>([])
  const [feedError,setFeedError]=useState('')
  const [interactionError,setInteractionError]=useState('')
  const [likingPost,setLikingPost]=useState<string|null>(null)
  const [commentPost,setCommentPost]=useState<string|null>(null)
  const [comments,setComments]=useState<FeedComment[]>([])
  const [commentsLoading,setCommentsLoading]=useState(false)
  const [commentError,setCommentError]=useState('')
  const [commentText,setCommentText]=useState('')
  const [commentSubmitting,setCommentSubmitting]=useState(false)

  useEffect(()=>{
    if(!supabaseConfigured||admin||creator||!['/app','/app/'].includes(location.pathname))return
    let active=true
    const loadFeed=async()=>{
      const {data,error}=await supabase.rpc('get_feed_posts',{p_limit:30})
      if(!active)return
      if(error){setFeedError(error.message);setPosts([])}
      else{setFeedError('');setPosts((data||[]) as FeedPost[])}
    }
    void loadFeed()
    const timer=window.setInterval(()=>{if(document.visibilityState==='visible')void loadFeed()},30000)
    window.addEventListener('focus',loadFeed)
    return ()=>{active=false;window.clearInterval(timer);window.removeEventListener('focus',loadFeed)}
  },[admin,creator,location.pathname])

  const loadComments=useCallback(async(postId:string)=>{
    setCommentsLoading(true)
    setCommentError('')
    const {data,error}=await supabase.rpc('get_post_comments',{p_post:postId,p_limit:100})
    if(error){setComments([]);setCommentError(error.message)}
    else setComments((data||[]) as FeedComment[])
    setCommentsLoading(false)
  },[])

  useEffect(()=>{
    if(commentPost)void loadComments(commentPost)
    else{setComments([]);setCommentText('');setCommentError('')}
  },[commentPost,loadComments])

  async function toggleLike(postId:string){
    const post=posts.find(item=>item.id===postId)
    if(!post||post.liked_by_me||likingPost)return
    setInteractionError('')
    if(!supabaseConfigured){setInteractionError(text('Configurez Supabase pour utiliser les interactions payantes.','Configure Supabase to use paid interactions.'));return}
    setLikingPost(postId)
    const {data,error}=await supabase.rpc('toggle_like',{p_post:postId,p_request:newIdempotencyId()})
    setLikingPost(null)
    if(error){
      setInteractionError(error.message.includes('INSUFFICIENT_BALANCE')
        ? text('Votre solde est insuffisant pour effectuer cette interaction. Rechargez votre portefeuille pour continuer.','Your balance is too low for this interaction. Top up your wallet to continue.')
        : error.message)
      return
    }
    const result=data as {liked?:boolean;already_liked?:boolean}|null
    if(!result?.liked){setInteractionError(text('Le like n’a pas pu être enregistré.','The like could not be saved.'));return}
    setPosts(current=>current.map(item=>item.id===postId?{
      ...item,
      liked_by_me:true,
      likes_count:item.likes_count+(result.already_liked?0:1),
    }:item))
  }

  async function submitComment(postId:string){
    const body=commentText.trim()
    if(!body||commentSubmitting)return
    setCommentError('')
    if(!supabaseConfigured){setCommentError(text('Configurez Supabase pour utiliser les interactions payantes.','Configure Supabase to use paid interactions.'));return}
    setCommentSubmitting(true)
    const {error}=await supabase.rpc('add_paid_comment',{p_post:postId,p_request:newIdempotencyId(),p_body:body})
    if(error){
      setCommentError(error.message.includes('INSUFFICIENT_BALANCE')
        ? text('Votre solde est insuffisant pour effectuer cette interaction. Rechargez votre portefeuille pour continuer.','Your balance is too low for this interaction. Top up your wallet to continue.')
        : error.message)
      setCommentSubmitting(false)
      return
    }
    setInteractionError('')
    setCommentText('')
    setPosts(current=>current.map(item=>item.id===postId?{...item,comments_count:item.comments_count+1}:item))
    await loadComments(postId)
    setCommentSubmitting(false)
  }
  if(admin){
    if(location.pathname.includes('/settings'))return <AdminVisualSettings/>
    return <AdminRouteArea/>
  }
  if(creator)return <CreatorArea creatorPlus={creatorPlus}/>
  if(location.pathname.includes('/wallet'))return <WalletArea/>
  if(location.pathname.includes('/profile'))return <ProfileArea/>
  if(location.pathname.includes('/explore')||location.pathname.includes('/search'))return <ExploreArea/>
  if(location.pathname.includes('/notifications')||location.pathname.includes('/messages'))return <InboxArea initialTab={location.pathname.includes('/messages')?'messages':'notifications'}/>
  if(location.pathname.includes('/following'))return <FollowingArea/>
  if(location.pathname.includes('/history'))return <TransactionHistory/>
  if(location.pathname.includes('/settings'))return <UserSettings/>
  if(location.pathname.includes('/help'))return <SimpleArea title={text('Aide','Help')} text={text('Besoin d’assistance ? Contactez l’équipe via contact@likora.site.','Need help? Contact our team at contact@likora.site.')}/>
  const activeCommentPost=posts.find(post=>post.id===commentPost)
  return <section className="likora-feed"><div className="feed-column">
    <div className="feed-create">
      <div className="feed-avatar"><UserRound/></div>
      <button onClick={()=>navigate?.('/creator/publish')}>{text('À quoi pensez-vous ?','What’s on your mind?')}</button>
    </div>
    {feedError&&<div className="form-error" role="alert">{text('Impossible de charger le fil','Could not load the feed')}: {feedError}</div>}
    {interactionError&&<div className="interaction-error" role="status">{interactionError}<Link to="/app/wallet">{text('Recharger mon portefeuille','Top up my wallet')}</Link></div>}
    {posts.length===0&&!feedError?<div className="feed-empty"><div className="feed-empty-icon"><Clapperboard/></div><span>{text('Votre fil est prêt','Your feed is ready')}</span><h2>{text('Aucune publication pour le moment','No posts yet')}</h2><p>{text('Découvrez les créateurs et suivez ceux qui inspirent votre univers.','Discover creators and follow those who inspire you.')}</p><Link className="likora-primary" to="/app/explore">{text('Explorer LIKORA','Explore LIKORA')} <ChevronRight size={17}/></Link></div>:posts.map(post=>{
      const mediaUrl=post.storage_path?supabase.storage.from('post-media').getPublicUrl(post.storage_path).data.publicUrl:''
      const isImage=post.mime_type?.startsWith('image/')||post.content_type==='photo'
      const isVideo=post.mime_type?.startsWith('video/')||post.content_type==='video'
      const isAudio=post.mime_type?.startsWith('audio/')||post.content_type==='music'
      const displayName=post.creator_name||text('Créateur LIKORA','LIKORA creator')
      return <article className="post-card social-post" key={post.id}>
        <header><div className="post-author-avatar"><UserRound/>{post.creator_avatar_url&&<img src={post.creator_avatar_url} alt={displayName} onError={event=>{event.currentTarget.style.display='none'}}/>}</div><div><Link to={`/creators/${post.creator_id}`}><strong>{displayName}</strong></Link><span>{new Date(post.created_at).toLocaleDateString(lang==='fr'?'fr-FR':'en-US',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</span></div><button aria-label={text('Options','Options')}><Menu size={20}/></button></header>
        {post.category&&<span className="post-category">{post.category}</span>}
        {post.title&&<h2 className="post-title">{post.title}</h2>}
        {post.body&&<p className="post-text">{post.body}</p>}
        {mediaUrl&&<div className={`social-post-media ${post.content_type}`}>
          {isImage?<img src={mediaUrl} alt={post.title||displayName} loading="lazy"/>:isVideo?<video src={mediaUrl} controls preload="metadata" aria-label={post.title||displayName}/>:isAudio?<audio src={mediaUrl} controls preload="metadata"/>:null}
        </div>}
        <footer>
          <button className={post.liked_by_me?'liked':''} aria-pressed={post.liked_by_me} disabled={post.liked_by_me||likingPost===post.id} onClick={()=>void toggleLike(post.id)}><Heart/><span>{post.liked_by_me?text('Aimé','Liked'):text('Aimer','Like')} · {Number(post.likes_count).toLocaleString(lang==='fr'?'fr-FR':'en-US')}</span>{!post.liked_by_me&&<small>25 FCFA</small>}</button>
          <button onClick={()=>{setCommentError('');setCommentPost(post.id)}}><MessageCircle/><span>{text('Commenter','Comment')} · {Number(post.comments_count).toLocaleString(lang==='fr'?'fr-FR':'en-US')}</span><small>10 FCFA</small></button>
          <button onClick={()=>navigator.share?.({title:post.title||'LIKORA',text:post.body||undefined})}><Send/><span>{text('Partager','Share')}</span></button>
          <button><ShieldAlert/><span>{text('Signaler','Report')}</span></button>
        </footer>
      </article>
    })}
  </div><aside className="feed-sidebar">
    <div className="sidebar-card creator-picks"><div className="sidebar-card-title"><h3>{text('Créateurs à découvrir','Creators to discover')}</h3><Link to="/app/explore">{text('Voir tout','See all')}</Link></div>{visualImages.creators.map((src,index)=><div className="creator-suggestion" key={src}><img src={src} alt={text('Créateur africain','African creator')}/><div><strong>{['Awa K.','Joël M.','Merveille P.'][index]}</strong><span>{(lang==='fr'?['Musique','Photographie','Vidéo']:['Music','Photography','Video'])[index]}</span></div><button>{text('Suivre','Follow')}</button></div>)}</div>
  </aside>{commentPost&&<div className="comment-modal" role="dialog" aria-modal="true" aria-labelledby="post-comments-title"><button className="profile-modal-backdrop" aria-label={text('Fermer','Close')} onClick={()=>setCommentPost(null)}/><article><button className="modal-close" onClick={()=>setCommentPost(null)} aria-label={text('Fermer','Close')}><X/></button><h2 id="post-comments-title">{text('Commentaires','Comments')} · {Number(activeCommentPost?.comments_count||0)}</h2><p>{text('Chaque commentaire coûte 10 FCFA.','Each comment costs 10 FCFA.')}</p>
    <div className="comment-list">{commentsLoading?<p>{text('Chargement des commentaires...','Loading comments...')}</p>:commentError?<p className="form-error" role="alert">{commentError}</p>:comments.length===0?<p>{text('Aucun commentaire pour le moment.','No comments yet.')}</p>:comments.map(comment=><article className="comment-item" key={comment.comment_id}><div className="comment-avatar">{comment.author_avatar_url?<img src={comment.author_avatar_url} alt={comment.author_name||''}/>:<UserRound/>}</div><div><header><strong>{comment.author_name||text('Utilisateur','User')}</strong><time>{new Date(comment.created_at).toLocaleString(lang==='fr'?'fr-FR':'en-US',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</time></header><p>{comment.body}</p></div></article>)}</div>
    {commentError&&comments.length>0&&<p className="form-error" role="alert">{commentError}</p>}
    {commentError.includes(text('Votre solde est insuffisant','Your balance is too low'))&&<Link className="comment-wallet-link" to="/app/wallet">{text('Recharger mon portefeuille','Top up my wallet')}</Link>}
    <textarea value={commentText} onChange={event=>setCommentText(event.target.value)} rows={3} placeholder={text('Écrire votre commentaire...','Write your comment...')}/>
    <button className="likora-primary" disabled={commentSubmitting||!commentText.trim()} onClick={()=>void submitComment(commentPost)}>{commentSubmitting?text('Publication...','Posting...'):text('Publier · 10 FCFA','Post · 10 FCFA')}</button></article></div>}</section>
}

function SimpleArea({title,text}:{title:string,text:string}) {return <section className="simple-area"><h1>{title}</h1><p>{text}</p></section>}

function ExploreArea(){
  const text=useText()
  const {lang}=useAppLanguage()
  const [query,setQuery]=useState('')
  const [category,setCategory]=useState('Tous')
  const [view,setView]=useState<'grid'|'circle'|'list'>('grid')
  const [creators,setCreators]=useState<PublicCreatorRecord[]>([])
  const [loading,setLoading]=useState(true)
  const [loadError,setLoadError]=useState('')
  useEffect(()=>{
    let active=true
    supabase.rpc('get_public_creators',{p_username:null}).then(({data,error})=>{
      if(!active)return
      if(error){setLoadError(error.message);setCreators([])}
      else setCreators((data||[]) as PublicCreatorRecord[])
      setLoading(false)
    })
    return ()=>{active=false}
  },[])
  const filtered=creators.filter(creator=>(category==='Tous'||creator.category===category)&&`${creator.full_name} ${creator.username} ${creator.category} ${creator.bio||''}`.toLowerCase().includes(query.toLowerCase()))
  const categoryLabel=(value:string)=>value==='Musique'&&lang==='en'?'Music':value==='Photographie'&&lang==='en'?'Photography':value==='Vidéo'&&lang==='en'?'Video':value
  return <section className="explore-page"><div className="explore-header"><div><span className="eyebrow">{text('DÉCOUVRIR LIKORA','DISCOVER LIKORA')}</span><h1>{text('Explorer les talents','Discover creators')}</h1></div><div className="search-field"><Search/><input value={query} onChange={event=>setQuery(event.target.value)} placeholder={text('Rechercher un créateur ou une catégorie','Search creators or categories')}/></div></div><div className="explore-toolbar"><div className="category-pills"><button className={category==='Tous'?'active':''} onClick={()=>setCategory('Tous')}>{text('Tous','All')}</button>{Array.from(new Set(creators.map(creator=>creator.category).filter(Boolean))).map(item=><button className={category===item?'active':''} key={item} onClick={()=>setCategory(item)}>{categoryLabel(item)}</button>)}</div><div className="view-switch"><button className={view==='grid'?'active':''} onClick={()=>setView('grid')} title={text('Grille','Grid')}><div className="grid-icon"/></button><button className={view==='circle'?'active':''} onClick={()=>setView('circle')} title={text('Cercle','Circle')}><Users size={16}/></button><button className={view==='list'?'active':''} onClick={()=>setView('list')} title={text('Liste','List')}><ReceiptText size={16}/></button></div></div>{loading?<div className="search-empty"><p>{text('Chargement des créateurs...','Loading creators...')}</p></div>:loadError?<div className="search-empty"><Search/><h2>{text('Créateurs indisponibles','Creators unavailable')}</h2><p>{loadError}</p></div>:filtered.length===0?<div className="search-empty"><Search/><h2>{text('Aucun créateur à afficher','No creators to show')}</h2><p>{text('Les profils créateurs actifs apparaîtront ici. Essayez une autre recherche.','Active creator profiles will appear here. Try another search.')}</p></div>:<div className={`explore-creators ${view}`}>{filtered.map(creator=><article key={creator.creator_id} className="explore-profile"><Link className="profile-cover-button" to={`/creators/${creator.creator_id}`} aria-label={`${text('Voir le profil de','View the profile of')} ${creator.full_name}`}><img src={creator.avatar_url||'/likora-logo.png'} alt={creator.full_name}/></Link><div className="explore-profile-info"><h3>{creator.full_name}</h3><span>{creator.category||text('Créateur LIKORA','LIKORA creator')}</span><p>{creator.bio||text('Découvrez ses publications et rejoignez sa communauté.','Explore their posts and join their community.')}</p><small>{creator.follower_count.toLocaleString(lang==='fr'?'fr-FR':'en-US')} {text('abonnés','followers')} · {creator.published_posts} {text('publications','posts')}</small><Link className="likora-primary" to={`/creators/${creator.creator_id}`}>{text('Voir le profil','View profile')}</Link></div></article>)}</div>}</section>
}

type PublicCreatorRecord={
  creator_id:string
  full_name:string
  username:string
  avatar_url:string|null
  bio:string|null
  category:string
  follower_count:number
  published_posts:number
  plan_id:string
}

type PublicCreatorStats={
  follower_count:number
  published_posts:number
  likes_received:number
  comments_received:number
  video_count:number
  photo_count:number
  music_count:number
  text_count:number
}

type PublicCreatorPost={
  post_id:string
  title:string|null
  body:string|null
  content_type:'text'|'photo'|'video'|'music'
  category:string|null
  created_at:string
  storage_path:string|null
  mime_type:string|null
  likes_count:number
  comments_count:number
}

function PublicCreatorPage(){
  const {creatorId=''}=useParams()
  const navigate=useNavigate()
  const {lang}=useAppLanguage()
  const english=lang==='en'
  const [creator,setCreator]=useState<PublicCreatorRecord|null>(null)
  const [stats,setStats]=useState<PublicCreatorStats|null>(null)
  const [posts,setPosts]=useState<PublicCreatorPost[]>([])
  const [loading,setLoading]=useState(true)
  const [postsLoading,setPostsLoading]=useState(false)
  const [following,setFollowing]=useState(false)
  const [userId,setUserId]=useState('')
  const [insideAccount,setInsideAccount]=useState(false)
  const [activeTab,setActiveTab]=useState<'all'|'video'|'photo'|'music'|'text'|'about'>('all')
  const [message,setMessage]=useState('')
  useEffect(()=>{
    let active=true
    async function load(){
      const [{data,error},sessionResult]=await Promise.all([
        supabase.rpc('get_public_creators',{p_username:creatorId}),
        supabase.auth.getSession(),
      ])
      if(!active)return
      if(sessionResult.error)setMessage(sessionResult.error.message)
      else setInsideAccount(!!sessionResult.data.session)
      const record=error?null:((data||[]) as PublicCreatorRecord[])[0]||null
      if(record)setPostsLoading(true)
      setCreator(record)
      if(error)setMessage(error.message)
      if(record){
        const [statsResult,sessionResult]=await Promise.all([
          supabase.rpc('get_public_creator_stats',{p_creator:record.creator_id}),
          supabase.auth.getSession(),
        ])
        if(!active)return
        if(statsResult.error)setMessage(statsResult.error.message)
        else setStats(((statsResult.data||[]) as PublicCreatorStats[])[0]||null)
        const currentUserId=sessionResult.data.session?.user.id||''
        setUserId(currentUserId)
        if(currentUserId){
          const {data:follow}=await supabase.from('follows').select('creator_id').eq('follower_id',currentUserId).eq('creator_id',record.creator_id).maybeSingle()
          if(active)setFollowing(!!follow)
        }
      }
      if(active)setLoading(false)
    }
    void load()
    return ()=>{active=false}
  },[creatorId])
  useEffect(()=>{
    const publicCreatorId=creator?.creator_id
    if(!publicCreatorId)return
    let active=true
    const contentType=activeTab==='all'||activeTab==='about'?null:activeTab
    supabase.rpc('get_public_creator_posts',{
      p_creator:publicCreatorId,
      p_content_type:contentType,
      p_limit:30,
      p_offset:0,
    }).then(({data,error})=>{
      if(!active)return
      if(error)setMessage(error.message)
      else setPosts((data||[]) as PublicCreatorPost[])
      setPostsLoading(false)
    })
    return ()=>{active=false}
  },[creator?.creator_id,activeTab])
  async function toggleFollow(){
    if(!creator)return
    if(!userId){window.location.assign('/connexion');return}
    setMessage('')
    const result=following
      ?await supabase.from('follows').delete().eq('follower_id',userId).eq('creator_id',creator.creator_id)
      :await supabase.from('follows').insert({follower_id:userId,creator_id:creator.creator_id})
    if(result.error){setMessage(result.error.message);return}
    setFollowing(!following)
    const nextFollowerCount=Math.max(0,creator.follower_count+(following?-1:1))
    setCreator({...creator,follower_count:nextFollowerCount})
    setStats(previous=>previous?{...previous,follower_count:nextFollowerCount}:previous)
  }
  async function shareProfile(){
    if(!creator)return
    const url=window.location.href
    try{
      if(navigator.share)await navigator.share({title:creator.full_name,text:`Découvrez ${creator.full_name} sur LIKORA`,url})
      else{
        await navigator.clipboard.writeText(url)
        setMessage(english?'Profile link copied.':'Lien du profil copié.')
      }
    }catch(error){
      if(error instanceof Error&&error.name!=='AbortError')setMessage(error.message)
    }
  }
  function openMessages(){
    if(!userId){window.location.assign('/connexion');return}
    navigate('/app/messages')
  }
  const renderPage=(content:React.ReactNode)=>insideAccount?<AppShell content={content}/>:<PublicLayout>{content}</PublicLayout>
  if(loading)return renderPage(<section className="public-creator-page"><div className="admin-loading">{english?'Loading creator profile...':'Chargement du profil créateur...'}</div></section>)
  if(!creator)return renderPage(<section className="public-creator-page"><div className="search-empty"><UserRound/><h1>{english?'Creator profile not found':'Profil créateur introuvable'}</h1><p>{message||(english?'This profile is not publicly available.':'Ce profil n’est pas disponible publiquement.')}</p><Link className="likora-primary" to="/creators">{english?'Explore creators':'Explorer les créateurs'}</Link></div></section>)
  const postCount=Number(stats?.published_posts??creator.published_posts)
  const tabs=[
    {key:'all' as const,label:english?`All content (${postCount})`:`Tous les contenus (${postCount})`},
    {key:'video' as const,label:english?`Videos (${Number(stats?.video_count||0)})`:`Vidéos (${Number(stats?.video_count||0)})`},
    {key:'photo' as const,label:english?`Photos (${Number(stats?.photo_count||0)})`:`Photos (${Number(stats?.photo_count||0)})`},
    {key:'music' as const,label:english?`Music & Audio (${Number(stats?.music_count||0)})`:`Musiques & Audio (${Number(stats?.music_count||0)})`},
    {key:'text' as const,label:english?`Posts (${Number(stats?.text_count||0)})`:`Publications (${Number(stats?.text_count||0)})`},
    {key:'about' as const,label:english?'About':'À propos'},
  ]
  const ownProfile=userId===creator.creator_id
  const creatorPlan=creator.plan_id==='creator_plus'?(english?'Creator Plus':'Créateur Plus'):(english?'Creator':'Créateur')
  return renderPage(<section className="public-creator-page">
    <article className="public-creator-profile">
      <div className="public-creator-cover" role="img" aria-label={`Bannière du profil de ${creator.full_name}`}>
        <img src="/likora-creator-cover.png" alt="LIKORA"/>
        <div className="public-creator-cover-shade"/>
      </div>
      <div className="public-creator-details">
        <div className="public-creator-avatar">{creator.avatar_url?<img src={creator.avatar_url} alt={creator.full_name}/>:<UserRound/>}</div>
        <div className="public-creator-profile-content">
          <div className="public-creator-topline">
            <div className="public-creator-identity">
              <div className="public-creator-name"><h1>{creator.full_name}</h1><BadgeCheck size={19} aria-label={english?'Active creator account':'Compte créateur actif'}/></div>
              <p>@{creator.username}</p>
            </div>
            <span className="public-creator-category">{creator.category||(english?'LIKORA creator':'Créateur LIKORA')} · {creatorPlan}</span>
            <div className="public-creator-actions">
              {!ownProfile&&<button className={`public-creator-follow${following?' following':''}`} onClick={toggleFollow}>{following?(english?'Following':'Abonné'):(english?'Follow':'S’abonner')}</button>}
              <button className="public-creator-share" onClick={shareProfile}><Share2 size={16}/>{english?'Share profile':'Partager le profil'}</button>
              {!ownProfile&&<button className="public-creator-icon-button" onClick={openMessages} aria-label={english?'Send a message':'Envoyer un message'}><Mail size={17}/></button>}
            </div>
          </div>
          {creator.bio&&<p className="public-creator-bio">{creator.bio}</p>}
          <div className="public-creator-bottomline">
            <div className="public-creator-stats">
              <article><strong>{Number(stats?.follower_count??creator.follower_count).toLocaleString(english?'en-US':'fr-FR')}</strong><span>{english?'Followers':'Abonnés'}</span></article>
              <article><strong>{Number(stats?.likes_received||0).toLocaleString(english?'en-US':'fr-FR')}</strong><span>{english?'Likes received':'Likes reçus'}</span></article>
              <article><strong>{postCount.toLocaleString(english?'en-US':'fr-FR')}</strong><span>{english?'Posts':'Publications'}</span></article>
              <article><strong>{Number(stats?.comments_received||0).toLocaleString(english?'en-US':'fr-FR')}</strong><span>{english?'Comments':'Commentaires'}</span></article>
            </div>
            {ownProfile&&<div className="public-creator-owner-actions"><Link to="/creator/settings"><Settings size={15}/>{english?'Manage profile':'Gérer mon profil'}</Link><Link to="/creator/stats"><BarChart3 size={15}/>{english?'Statistics':'Statistiques'}</Link></div>}
          </div>
        </div>
      </div>
    </article>
    {message&&<div className="public-creator-message" role="status">{message}</div>}
    <nav className="public-creator-tabs" aria-label="Contenus du créateur">
      {tabs.map(tab=><button type="button" className={activeTab===tab.key?'active':''} key={tab.key} onClick={()=>{setPostsLoading(tab.key!=='about');setActiveTab(tab.key)}}>{tab.label}</button>)}
    </nav>
    {activeTab==='about'?<section className="public-creator-about"><span className="eyebrow">{english?'ABOUT':'À PROPOS'}</span><h2>{english?`${creator.full_name}'s world`:`L’univers de ${creator.full_name}`}</h2><p>{creator.bio||(english?'This creator has not added a bio yet.':'Ce créateur n’a pas encore ajouté de biographie.')}</p><span>{creator.category||(english?'LIKORA creator':'Créateur LIKORA')} · {creatorPlan}</span></section>:postsLoading?<div className="creator-empty"><p>{english?'Loading posts...':'Chargement des publications...'}</p></div>:posts.length===0?<div className="creator-empty"><Clapperboard/><h2>{english?'No posts yet':'Pas encore de publication'}</h2><p>{english?`New creations by ${creator.full_name} will appear here.`:`Les nouvelles créations de ${creator.full_name} s’afficheront ici.`}</p></div>:<div className="public-post-grid">{posts.map(post=>{
      const mediaUrl=post.storage_path?supabase.storage.from('post-media').getPublicUrl(post.storage_path).data.publicUrl:''
      const isImage=post.mime_type?.startsWith('image/')
      const isVideo=post.content_type==='video'||post.mime_type?.startsWith('video/')
      const isAudio=post.content_type==='music'||post.mime_type?.startsWith('audio/')
      return <article className="public-post-card" key={post.post_id}>
        <div className={`public-post-media ${post.content_type}`}>
          {mediaUrl&&isImage?<img src={mediaUrl} alt={post.title||(english?'Creator post':'Publication de créateur')}/>:mediaUrl&&isVideo?<video src={mediaUrl} controls preload="metadata" aria-label={post.title||(english?'Creator video':'Vidéo du créateur')}/>:mediaUrl&&isAudio?<div className="public-post-audio"><Music2/><span>{post.title||(english?'Listen to this post':'Écouter la publication')}</span><audio src={mediaUrl} controls preload="metadata"/></div>:<div className="public-post-placeholder">{post.content_type==='photo'?<ImageIcon/>:post.content_type==='music'?<Music2/>:post.content_type==='video'?<Video/>:<Clapperboard/>}<span>{post.content_type==='text'?(english?'Post':'Publication'):post.content_type}</span></div>}
          {isVideo&&<span className="public-post-type"><Video size={13}/> {english?'Video':'Vidéo'}</span>}
        </div>
        <div className="public-post-copy">
          <span>{post.category||post.content_type}</span>
          <h3>{post.title||(english?'Untitled post':'Publication sans titre')}</h3>
          {post.body&&<p>{post.body}</p>}
          <small>{new Date(post.created_at).toLocaleDateString(english?'en-US':'fr-FR',{day:'numeric',month:'long',year:'numeric'})}</small>
          <div className="public-post-actions"><span><Heart size={15}/> {Number(post.likes_count).toLocaleString(english?'en-US':'fr-FR')}</span><span><MessageCircle size={15}/> {Number(post.comments_count).toLocaleString(english?'en-US':'fr-FR')}</span><span>{english?'Like · 25 FCFA':'Aimer · 25 FCFA'}</span><span>{english?'Comment · 10 FCFA':'Commenter · 10 FCFA'}</span></div>
        </div>
      </article>
    })}</div>}
  </section>)
}

function TransactionHistory(){
  const text=useText()
  const {lang}=useAppLanguage()
  const [rows,setRows]=useState<Record<string,unknown>[]>([])
  const [filter,setFilter]=useState('all')
  useEffect(()=>{
    if(!supabaseConfigured)return
    supabase.auth.getUser().then(({data})=>{
      if(!data.user)return
      supabase.from('wallet_transactions').select('*').eq('wallet_owner',data.user.id).order('created_at',{ascending:false}).limit(100).then(({data:ledger})=>setRows((ledger||[]) as Record<string,unknown>[]))
    })
  },[])
  const filtered=rows.filter(row=>filter==='all'||String(row.category||'').includes(filter))
  return <section className="wallet-history-page"><div className="wallet-heading"><div><span className="eyebrow">{text('HISTORIQUE FINANCIER','TRANSACTION HISTORY')}</span><h1>{text('Toutes vos transactions','All transactions')}</h1></div></div><div className="history-filters"><button className={filter==='all'?'active':''} onClick={()=>setFilter('all')}>{text('Tout','All')}</button><button className={filter==='recharge'?'active':''} onClick={()=>setFilter('recharge')}>{text('Recharges','Top-ups')}</button><button className={filter==='like'?'active':''} onClick={()=>setFilter('like')}>{text('Likes','Likes')}</button><button className={filter==='comment'?'active':''} onClick={()=>setFilter('comment')}>{text('Commentaires','Comments')}</button><button className={filter==='withdrawal'?'active':''} onClick={()=>setFilter('withdrawal')}>{text('Retraits','Withdrawals')}</button></div><div className="wallet-history"><div className="wallet-timeline">{filtered.length===0?<div className="wallet-empty"><ReceiptText/><h3>{text('Aucune transaction','No transactions')}</h3><p>{text('Les opérations financières apparaîtront ici après validation.','Financial transactions will appear here once available.')}</p></div>:filtered.map(row=><article key={String(row.id)}><span className={`wallet-direction ${String(row.direction)}`}>{String(row.direction)}</span><div><strong>{String(row.category||row.reference_type).replaceAll('_',' ')}</strong><small>{row.created_at?new Date(String(row.created_at)).toLocaleString(lang==='fr'?'fr-FR':'en-US'):''}</small></div><strong>{row.direction==='debit'?'-':'+'}{formatFCFA(Number(row.amount||0))} FCFA</strong></article>)}</div></div></section>
}

function WalletArea(){
  const text=useText()
  const {lang}=useAppLanguage()
  const [balance,setBalance]=useState(0)
  const [transactions,setTransactions]=useState<Record<string,unknown>[]>([])
  const [recharges,setRecharges]=useState<Record<string,unknown>[]>([])
  const [amount,setAmount]=useState(500)
  const [provider,setProvider]=useState<'MTN'|'AIRTEL'>('MTN')
  const [proof,setProof]=useState<File|null>(null)
  const [numbers,setNumbers]=useState({MTN:'06 587 80 29',AIRTEL:'05 325 93 84'})
  const [submitting,setSubmitting]=useState(false)
  const [message,setMessage]=useState('')
  useEffect(()=>{
    if(!supabaseConfigured)return
    supabase.auth.getUser().then(({data})=>{
      if(!data.user)return
      Promise.all([
        supabase.from('wallets').select('available_balance').eq('user_id',data.user.id).maybeSingle(),
        supabase.from('wallet_transactions').select('*').eq('wallet_owner',data.user.id).order('created_at',{ascending:false}).limit(30),
        supabase.from('payment_requests').select('*').eq('user_id',data.user.id).eq('kind','wallet_recharge').order('created_at',{ascending:false}),
      ]).then(([wallet,ledger,requests])=>{
        setBalance(Number(wallet.data?.available_balance||0))
        setTransactions((ledger.data||[]) as Record<string,unknown>[])
        setRecharges((requests.data||[]) as Record<string,unknown>[])
      })
    })
    supabase.from('platform_settings').select('key,value_json').in('key',['mtn_number','airtel_number']).then(({data})=>{
      const values=Object.fromEntries((data||[]).map(row=>[row.key,(row.value_json as {value:string}).value]))
      setNumbers({MTN:values.mtn_number||'06 587 80 29',AIRTEL:values.airtel_number||'05 325 93 84'})
    })
  },[])
  async function submitRecharge(){
    if(!proof){setMessage(text('Ajoutez la capture du reçu de paiement.','Upload a screenshot of your payment receipt.'));return}
    if(!['image/jpeg','image/png','image/webp'].includes(proof.type)||proof.size>5242880){setMessage(text('Format JPG, PNG ou WEBP accepté, 5 Mo maximum.','JPG, PNG, or WEBP up to 5 MB accepted.'));return}
    setSubmitting(true);setMessage('')
    const {data:{user}}=await supabase.auth.getUser()
    if(!user){setMessage(text('Veuillez vous connecter.','Please sign in.'));setSubmitting(false);return}
    const requestId=crypto.randomUUID()
    const path=`recharges/${user.id}/${Date.now()}-${proof.name}`
    const upload=await supabase.storage.from('payment-proofs').upload(path,proof,{contentType:proof.type})
    if(upload.error){setMessage(upload.error.message);setSubmitting(false);return}
    const {error}=await supabase.rpc('submit_wallet_recharge',{
      p_request:requestId,
      p_amount:amount*1000,
      p_provider:provider,
      p_transaction_number:null,
      p_proof_path:path,
      p_idempotency_key:newIdempotencyId(),
    })
    setSubmitting(false)
    if(error){setMessage(error.message);return}
    setMessage(text('Votre demande de recharge a été soumise et attend la vérification.','Your top-up request was submitted and is awaiting review.'))
    setProof(null)
  }
  const spent=transactions.filter(row=>row.direction==='debit'&&(row.category==='like_purchase'||row.category==='comment_purchase')).reduce((sum,row)=>sum+Number(row.amount||0),0)
  const credited=recharges.filter(row=>row.status==='validated').reduce((sum,row)=>sum+Number(row.amount||0),0)
  return <section className="wallet-page"><div className="wallet-heading"><div><span className="eyebrow">{text('MON PORTEFEUILLE','MY WALLET')}</span><h1>{text('Votre solde en FCFA','Your balance in FCFA')}</h1></div></div><div className="wallet-grid"><article className="wallet-balance"><span>{text('Solde disponible','Available balance')}</span><strong>{formatFCFA(balance)} <small>FCFA</small></strong><p>{text('Disponible pour vos likes et commentaires','Available for likes and comments')}</p><div className="wallet-balance-actions"><button onClick={()=>setAmount(500)}>500 FCFA</button><button onClick={()=>setAmount(1000)}>1 000 FCFA</button><button onClick={()=>setAmount(2000)}>2 000 FCFA</button></div></article><article className="wallet-stat"><span>{text('Dépenses','Spending')}</span><strong>{formatFCFA(spent)} FCFA</strong><p>{text('Likes et commentaires','Likes and comments')}</p></article><article className="wallet-stat"><span>{text('Recharges validées','Approved top-ups')}</span><strong>{formatFCFA(credited)} FCFA</strong><p>{text('Après validation LIKORA','After LIKORA approval')}</p></article></div><div className="wallet-recharge-panel"><div><span className="eyebrow">{text('RECHARGER MON PORTEFEUILLE','TOP UP MY WALLET')}</span><h2>{amount} FCFA</h2></div><div className="wallet-provider-switch"><button className={provider==='MTN'?'active':''} onClick={()=>setProvider('MTN')}>MTN Mobile Money</button><button className={provider==='AIRTEL'?'active':''} onClick={()=>setProvider('AIRTEL')}>Airtel Money</button></div><div className="wallet-payment-number"><span>{text('Numéro à utiliser','Payment number')}</span><strong>{numbers[provider]}</strong></div><label className="wallet-proof">{text('Justificatif du paiement','Payment receipt')}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={event=>setProof(event.target.files?.[0]||null)}/><span>{proof?.name||text('Ajouter une capture JPG, PNG ou WEBP','Upload a JPG, PNG, or WEBP screenshot')}</span></label>{message&&<div className="form-error">{message}</div>}<button className="likora-primary" disabled={submitting} onClick={submitRecharge}>{submitting?text('Soumission...','Submitting...'):text('Soumettre ma recharge','Submit top-up')}</button></div><div className="wallet-history"><div className="section-row"><h2>{text('Historique des transactions','Transaction history')}</h2></div>{transactions.length===0?<div className="wallet-empty"><ReceiptText/><h3>{text('Aucune transaction','No transactions')}</h3><p>{text('Vos recharges et dépenses apparaîtront ici.','Your top-ups and spending will appear here.')}</p></div>:<div className="wallet-timeline">{transactions.map(row=><article key={String(row.id)}><span className={`wallet-direction ${String(row.direction)}`}>{String(row.direction)}</span><div><strong>{String(row.category||row.reference_type).replaceAll('_',' ')}</strong><small>{row.created_at?new Date(String(row.created_at)).toLocaleString(lang==='fr'?'fr-FR':'en-US'):''}</small></div><strong>{row.direction==='debit'?'-':'+'}{formatFCFA(Number(row.amount||0))} FCFA</strong></article>)}</div>}</div></section>
}

function ProfileArea(){
  const text=useText()
  const {lang}=useAppLanguage()
  const [profile,setProfile]=useState<{full_name:string;username:string;bio:string;avatar_url:string;created_at:string}|null>(null)
  const [editing,setEditing]=useState(false)
  const [saving,setSaving]=useState(false)
  useEffect(()=>{
    const localAvatar=localStorage.getItem('likora_local_avatar')
    if(localAvatar) setProfile(previous=>previous?{...previous,avatar_url:localAvatar}:{full_name:'Membre LIKORA',username:'membre',bio:'',avatar_url:localAvatar,created_at:new Date().toISOString()})
    if(!supabaseConfigured)return
    supabase.auth.getUser().then(({data})=>{
      if(!data.user)return
      supabase.from('profiles').select('full_name,username,bio,avatar_url,created_at').eq('id',data.user.id).maybeSingle().then(({data:row})=>{
        const localAvatar=localStorage.getItem('likora_local_avatar')
        setProfile(row?{...row,avatar_url:String(row.avatar_url||localAvatar||'')} as typeof profile: null)
      })
    })
  },[])
  async function saveProfile(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault()
    if(!supabaseConfigured||!profile)return
    setSaving(true)
    const data=new FormData(event.currentTarget)
    await supabase.auth.getUser().then(({data:user})=>{
      if(user.user)supabase.from('profiles').update({full_name:data.get('full_name'),username:data.get('username'),bio:data.get('bio')}).eq('id',user.user.id)
    })
    setProfile({...profile,full_name:String(data.get('full_name')),username:String(data.get('username')),bio:String(data.get('bio'))})
    setSaving(false);setEditing(false)
  }
  async function uploadAvatar(file?:File){
    if(!file)return
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5242880)return
    const previewUrl=await fileToDataUrl(file)
    setProfile(previous=>previous?{...previous,avatar_url:previewUrl}:previous)
    try{
      localStorage.setItem('likora_local_avatar',previewUrl)
    }catch{}
    window.dispatchEvent(new CustomEvent('likora-avatar-change',{detail:{url:previewUrl}}))
    if(!supabaseConfigured){
      setSaving(false)
      return
    }
    const {data:{user}}=await supabase.auth.getUser();if(!user)return
    const path=`avatars/${user.id}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,'_')}`
    const upload=await supabase.storage.from('post-media').upload(path,file,{contentType:file.type,upsert:true,cacheControl:'3600'})
    if(upload.error)return
    const {data}=supabase.storage.from('post-media').getPublicUrl(path)
    const publicUrl=`${data.publicUrl}?v=${Date.now()}`
    await supabase.from('profiles').update({avatar_url:publicUrl}).eq('id',user.id)
    setProfile(previous=>previous?{...previous,avatar_url:publicUrl}:previous)
  }
  return <section className="profile-page-premium"><div className="profile-cover-premium"><div className="profile-cover-pattern"/></div><div className="profile-main"><div className="profile-avatar-premium">{profile?.avatar_url?<img src={profile.avatar_url} alt={text('Photo de profil','Profile photo')} onError={event=>{event.currentTarget.style.display='none'}}/>:<UserRound/>}<label title={text('Changer la photo','Change photo')}><Upload/><input type="file" accept="image/jpeg,image/png,image/webp" onChange={event=>uploadAvatar(event.target.files?.[0])}/></label></div><div className="profile-details"><span className="eyebrow">{text('MON PROFIL','MY PROFILE')}</span><h1>{profile?.full_name||text('Membre LIKORA','LIKORA member')}</h1><p>@{profile?.username||'membre'}</p><small>{text('Membre depuis','Member since')} {profile?.created_at?new Date(profile.created_at).toLocaleDateString(lang==='fr'?'fr-FR':'en-US',{month:'long',year:'numeric'}):text('aujourd’hui','today')}</small></div><button className="likora-primary" onClick={()=>setEditing(value=>!value)}>{text('Modifier le profil','Edit profile')}</button></div>{editing?<form className="profile-edit" onSubmit={saveProfile}><label>{text('Nom complet','Full name')}<input name="full_name" defaultValue={profile?.full_name||''} required/></label><label>{text('Nom d’utilisateur','Username')}<input name="username" defaultValue={profile?.username||''}/></label><label>{text('Biographie','Bio')}<textarea name="bio" defaultValue={profile?.bio||''} rows={4}/></label><button className="likora-primary" disabled={saving}>{saving?text('Enregistrement...','Saving...'):text('Enregistrer','Save')}</button></form>:<div className="profile-bio">{profile?.bio?<p>{profile.bio}</p>:<p>{text('Bienvenue sur LIKORA. Ajoutez une biographie pour présenter votre univers.','Welcome to LIKORA. Add a bio to introduce yourself.')}</p>}<div className="profile-stats"><article><strong>0</strong><span>{text('Publications','Posts')}</span></article><article><strong>0</strong><span>{text('Abonnés','Followers')}</span></article><article><strong>0</strong><span>{text('Abonnements','Following')}</span></article></div></div>}</section>
}

function InboxArea({initialTab}:{initialTab:'notifications'|'messages'}) {
  const text=useText()
  const {lang}=useAppLanguage()
  const [tab,setTab]=useState(initialTab)
  const [notifications,setNotifications]=useState<Array<{id:string;type:string;title:string;message:string;read:boolean;created_at:string}>>([])
  useEffect(()=>{
    if(!supabaseConfigured)return
    supabase.auth.getUser().then(({data})=>{
      if(!data.user)return
      supabase.from('notifications').select('id,type,title,message,read,created_at').eq('user_id',data.user.id).order('created_at',{ascending:false}).limit(30).then(({data:rows})=>setNotifications(rows||[]))
    })
  },[])
  function notificationContent(item:{type:string;title:string;message:string}){
    if(lang==='fr'&&item.type==='creator_subscription_activated'){
      const quota=item.message.match(/(\d+)\s*créations?/)?.[1]||'15'
      const plan=item.message.includes('Créateur Plus')?'Créateur Plus':'Créateur'
      return {title:item.title,message:`Votre abonnement ${plan} est actif. Vous pouvez publier jusqu’à ${quota} publications par mois, tous formats confondus.`}
    }
    if(lang==='fr')return {title:item.title,message:item.message}
    const titles:Record<string,string>={
      payment_required:'Activate your LIKORA account',
      account_activated:'Account activated',
      wallet_recharged:'Wallet top-up approved',
      payment_rejected:'Payment rejected',
      creator_subscription_activated:'Creator subscription activated',
    }
    if(item.type==='payment_required')return {title:titles[item.type],message:'Make the one-time 500 FCFA payment and submit your receipt.'}
    if(item.type==='account_activated')return {title:titles[item.type],message:'Your LIKORA account is now active.'}
    if(item.type==='wallet_recharged'){
      const amount=item.message.match(/([\d\s.,]+)\s*FCFA/)?.[1]
      return {title:titles[item.type],message:amount?`Your ${amount.trim()} FCFA top-up was approved and added to your wallet.`:'Your wallet top-up was approved and added to your wallet.'}
    }
    if(item.type==='creator_subscription_activated'){
      const plan=item.message.includes('Créateur Plus')?'Creator Plus':'Creator'
      const quota=item.message.match(/(\d+)\s*créations?/)?.[1]
      return {title:titles[item.type],message:`Your ${plan} subscription is active. You can publish up to ${quota|| (plan==='Creator Plus'?'30':'15')} posts per month, in any format.`}
    }
    if(item.type==='payment_rejected'){
      const reason=item.message.replace('Votre paiement a été refusé après vérification.','').replace('Refusé après vérification administrative','').trim()
      return {title:titles[item.type],message:`Your payment was rejected after review.${reason?` ${reason}`:''}`}
    }
    return {title:item.title,message:item.message}
  }
  return <section className="inbox-page"><div className="inbox-tabs"><button className={tab==='notifications'?'active':''} onClick={()=>setTab('notifications')}><Bell/>{text('Notifications','Notifications')}{notifications.filter(item=>!item.read).length>0&&<span>{notifications.filter(item=>!item.read).length}</span>}</button><button className={tab==='messages'?'active':''} onClick={()=>setTab('messages')}><MessageCircle/>{text('Messages','Messages')}</button></div>{tab==='notifications'?<div className="inbox-list">{notifications.length===0?<div className="inbox-empty"><Bell/><h2>{text('Aucune nouvelle notification','No new notifications')}</h2><p>{text('Vous serez informé des comptes activés, paiements, interactions et retraits.','You will be notified about account activations, payments, interactions, and withdrawals.')}</p></div>:notifications.map(item=>{const content=notificationContent(item);return <article className={!item.read?'unread':''} key={item.id}><div className="inbox-icon"><Bell/></div><div><strong>{content.title}</strong><p>{content.message}</p><span>{new Date(item.created_at).toLocaleDateString(lang==='fr'?'fr-FR':'en-US',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})}</span></div></article>})}</div>:<div className="messages-layout"><aside><div className="messages-search"><Search/><input placeholder={text('Rechercher une conversation','Search conversations')}/></div><div className="conversation-empty"><MessageCircle/><p>{text('Vos conversations apparaîtront ici.','Your conversations will appear here.')}</p></div></aside><div className="conversation-empty-state"><MessageCircle/><h2>{text('Vos messages','Your messages')}</h2><p>{text('Sélectionnez une conversation pour commencer.','Select a conversation to get started.')}</p></div></div>}</section>
}

function FollowingArea(){
  const text=useText()
  const navigate=useNavigate()
  const visual=useVisualSettings()
  const fallbackCreatorImage=visual.creators[0]
  const [following,setFollowing]=useState<Array<{id:string;name:string;category:string;src:string}>>([])
  const [loading,setLoading]=useState(true)
  const [loadError,setLoadError]=useState('')
  useEffect(()=>{
    let active=true
    async function load(){
      const {data:{user},error:authError}=await supabase.auth.getUser()
      if(authError){if(active){setLoadError(authError.message);setLoading(false)}return}
      if(!user){if(active){setLoadError(text('Connectez-vous pour consulter vos abonnements.','Sign in to view your following list.'));setLoading(false)}return}
      const {data:follows,error}=await supabase.from('follows').select('creator_id').eq('follower_id',user.id)
      if(error){if(active){setLoadError(error.message);setLoading(false)}return}
      const ids=(follows||[]).map(row=>row.creator_id)
      if(!ids.length){if(active){setFollowing([]);setLoading(false)}return}
      const [profilesResult,postsResult]=await Promise.all([
        supabase.from('profiles').select('id,full_name,avatar_url').in('id',ids),
        supabase.from('posts').select('creator_id,category,created_at').in('creator_id',ids).eq('status','published').order('created_at',{ascending:false}),
      ])
      if(profilesResult.error){if(active){setLoadError(profilesResult.error.message);setLoading(false)}return}
      if(postsResult.error&&active)setLoadError(postsResult.error.message)
      const categories=new Map<string,string>()
      for(const post of postsResult.data||[])if(!categories.has(post.creator_id))categories.set(post.creator_id,post.category||'')
      if(active){
        setFollowing((profilesResult.data||[]).map(profile=>({id:profile.id,name:profile.full_name||text('Créateur LIKORA','LIKORA creator'),category:categories.get(profile.id)||'',src:profile.avatar_url||fallbackCreatorImage})))
        setLoading(false)
      }
    }
    if(supabaseConfigured)void load();else setLoading(false)
    return()=>{active=false}
  },[text,fallbackCreatorImage])
  async function unfollow(creatorId:string){
    const {data:{user}}=await supabase.auth.getUser()
    if(!user)return
    const {error}=await supabase.from('follows').delete().eq('follower_id',user.id).eq('creator_id',creatorId)
    if(!error)setFollowing(rows=>rows.filter(creator=>creator.id!==creatorId))
  }
  return <section className="following-page"><div className="following-heading"><div><span className="eyebrow">{text('ABONNEMENTS SUIVIS','FOLLOWING')}</span><h1>{text('Vos créateurs','Your creators')}</h1></div><button className="likora-primary" onClick={()=>navigate('/app/explore')}>{text('Découvrir','Discover')} <Compass size={17}/></button></div>{loading?<div className="following-empty"><p>{text('Chargement...','Loading...')}</p></div>:loadError?<div className="following-empty"><p role="alert">{loadError}</p></div>:following.length===0?<div className="following-empty"><Users/><h2>{text('Vous ne suivez encore aucun créateur','You are not following any creators yet')}</h2><p>{text('Explorez les talents et rejoignez leurs communautés.','Discover creators and join their communities.')}</p><button className="likora-primary" onClick={()=>navigate('/app/explore')}>{text('Explorer les créateurs','Explore creators')}</button></div>:<div className="following-list">{following.map(creator=><article key={creator.id}><img src={creator.src} alt={creator.name}/><div className="following-info"><h3>{creator.name}</h3><span>{creator.category}</span></div><button className="following-action" onClick={()=>unfollow(creator.id)}>{text('Se désabonner','Unfollow')}</button></article>)}</div>}</section>
}

function UserSettings(){
  const text=useText()
  const {lang,setLang}=useAppLanguage()
  const [section,setSection]=useState('account')
  const [profile,setProfile]=useState<{full_name:string;username:string;bio:string} | null>(null)
  useEffect(()=>{
    if(!supabaseConfigured)return
    supabase.auth.getUser().then(({data})=>{
      if(!data.user)return
      supabase.from('profiles').select('full_name,username,bio').eq('id',data.user.id).maybeSingle().then(({data:row})=>setProfile(row as typeof profile))
    })
  },[])
  async function saveProfile(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault()
    if(!supabaseConfigured)return
    const data=new FormData(event.currentTarget)
    const {data:user}=await supabase.auth.getUser()
    if(user.user)await supabase.from('profiles').update({full_name:data.get('full_name'),username:data.get('username'),bio:data.get('bio')}).eq('id',user.user.id)
  }
  const navItems=[
    ['account',text('Compte','Account'),UserRound],
    ['privacy',text('Confidentialité','Privacy'),ShieldCheck],
    ['notifications',text('Notifications','Notifications'),Bell],
    ['security',text('Sécurité','Security'),ShieldAlert],
    ['language',text('Langue et région','Language and region'),Globe2],
    ['help',text('Aide','Help'),CircleHelp],
  ] as const
  const optionLabels=section==='privacy'
    ?(lang==='fr'?['Compte privé','Autoriser les mentions','Afficher mon activité']:['Private account','Allow mentions','Show my activity'])
    :section==='notifications'
      ?(lang==='fr'?['Likes','Commentaires','Nouveaux abonnés','Paiements']:['Likes','Comments','New followers','Payments'])
      :(lang==='fr'?['Confirmation des dépenses','Sessions actives','Adresse e-mail']:['Confirm payments','Active sessions','Email address'])
  const panelTitle=section==='privacy'?text('Confidentialité','Privacy'):section==='notifications'?text('Notifications','Notifications'):section==='security'?text('Sécurité','Security'):text('Aide','Help')
  return <section className="settings-page"><div className="settings-heading"><span className="eyebrow">{text('COMPTE','ACCOUNT')}</span><h1>{text('Paramètres','Settings')}</h1></div><div className="settings-layout"><aside>{navItems.map(([key,label,Icon])=><button type="button" key={key} className={section===key?'active':''} onClick={()=>setSection(key)}><Icon size={18}/>{label}</button>)}</aside><div className="settings-panel">
    {section==='account'&&<form onSubmit={saveProfile}><h2>{text('Informations personnelles','Personal information')}</h2><p>{text('Gérez les informations visibles sur votre profil LIKORA.','Manage the information shown on your LIKORA profile.')}</p><label>{text('Nom complet','Full name')}<input name="full_name" defaultValue={profile?.full_name||''}/></label><label>{text('Nom d’utilisateur','Username')}<input name="username" defaultValue={profile?.username||''}/></label><label>{text('Biographie','Bio')}<textarea name="bio" rows={4} defaultValue={profile?.bio||''}/></label><button className="likora-primary">{text('Enregistrer les modifications','Save changes')}</button></form>}
    {section==='language'&&<div className="language-settings"><h2>{text('Langue de l’application','Application language')}</h2><p>{text('Choisissez la langue utilisée sur tout LIKORA.','Choose the language used across LIKORA.')}</p><button type="button" className={lang==='fr'?'active':''} onClick={()=>setLang('fr')}><span>🇫🇷</span><div><strong>Français</strong><small>{lang==='fr'?'Langue actuelle':'Current language'}</small></div></button><button type="button" className={lang==='en'?'active':''} onClick={()=>setLang('en')}><span>🇬🇧</span><div><strong>English</strong><small>{lang==='en'?'Current language':'Langue actuelle'}</small></div></button></div>}
    {['privacy','notifications','security','help'].includes(section)&&<div className="settings-option-list"><h2>{panelTitle}</h2>{section==='help'?<p>{text('Besoin d’assistance ? Contactez l’équipe via contact@likora.site.','Need help? Contact our team at contact@likora.site.')}</p>:optionLabels.map((label,index)=><label className="setting-toggle" key={label}><span><strong>{label}</strong><small>{index===0?text('Configurez ce paramètre selon vos préférences.','Configure this setting to suit your preferences.'):text('Option disponible depuis votre compte.','Account preference.')}</small></span><input type="checkbox" defaultChecked={index<2}/><i/></label>)}</div>}
  </div></div></section>
}

function CreatorArea({creatorPlus=false}:{creatorPlus?:boolean}){
  const location=useLocation()
  if(location.pathname.includes('/publish')||location.pathname.includes('/posts'))return <CreatorPublish creatorPlus={creatorPlus}/>
  if(location.pathname.includes('/stats'))return <CreatorStats/>
  if(location.pathname.includes('/revenue')||location.pathname.includes('/wallet'))return <CreatorRevenue/>
  if(location.pathname.includes('/withdrawals'))return <CreatorWithdrawals/>
  if(location.pathname.includes('/subscription'))return <CreatorSubscription creatorPlus={creatorPlus}/>
  if(location.pathname.includes('/community'))return <CreatorCommunity/>
  if(location.pathname.includes('/settings'))return <CreatorSettings/>
  return <CreatorDashboard/>
}

function useCreatorAuth(){
  const [userId,setUserId]=useState<string|null>(null)
  useEffect(()=>{
    if(!supabaseConfigured)return
    supabase.auth.getUser().then(({data})=>setUserId(data.user?.id||null))
  },[])
  return userId
}

function CreatorDashboard(){
  const text=useText()
  const {lang}=useAppLanguage()
  const navigate=useNavigate()
  const userId=useCreatorAuth()
  const [posts,setPosts]=useState<Record<string,unknown>[]>([])
  const [likes,setLikes]=useState(0)
  const [comments,setComments]=useState(0)
  const [followers,setFollowers]=useState(0)
  const [available,setAvailable]=useState(0)
  const [loadError,setLoadError]=useState('')
  const [chart,setChart]=useState<number[]>(Array.from({length:30},()=>0))
  useEffect(()=>{
    if(!supabaseConfigured||!userId)return
    Promise.all([
      supabase.from('posts').select('id,created_at,status').eq('creator_id',userId).order('created_at',{ascending:false}),
      supabase.from('wallets').select('creator_available_millieme,blocked_balance,available_balance').eq('user_id',userId).maybeSingle(),
      supabase.from('follows').select('follower_id',{count:'exact'}).eq('creator_id',userId),
      supabase.from('wallet_transactions').select('created_at,category').eq('wallet_owner',userId).in('category',['creator_like_revenue','creator_comment_revenue']).gte('created_at',new Date(Date.now()-30*86400000).toISOString()).order('created_at',{ascending:true}),
    ]).then(([postResult,walletResult,followResult,interactionResult])=>{
      const error=postResult.error||walletResult.error||followResult.error||interactionResult.error
      if(error)setLoadError(error.message)
      const owned=postResult.data||[]
      setPosts(owned as Record<string,unknown>[]);setFollowers(followResult.count||0)
      setAvailable(Number(walletResult.data?.creator_available_millieme||walletResult.data?.available_balance||0))
      const buckets=Array.from({length:30},()=>0)
      for(const row of interactionResult.data||[]){
        const age=Math.floor((Date.now()-new Date(row.created_at).getTime())/86400000)
        if(age>=0&&age<30)buckets[29-age]+=1
      }
      setChart(buckets)
    })
  },[userId])
  useEffect(()=>{
    if(!supabaseConfigured||!userId)return
    let active=true
    const refreshInteractions=async()=>{
      const {data,error}=await supabase.rpc('get_public_creator_stats',{p_creator:userId})
      if(!active)return
      if(error){setLoadError(error.message);return}
      const stats=((data||[]) as PublicCreatorStats[])[0]
      setLikes(Number(stats?.likes_received||0))
      setComments(Number(stats?.comments_received||0))
    }
    void refreshInteractions()
    const timer=window.setInterval(()=>{if(document.visibilityState==='visible')void refreshInteractions()},15000)
    window.addEventListener('focus',refreshInteractions)
    return ()=>{active=false;window.clearInterval(timer);window.removeEventListener('focus',refreshInteractions)}
  },[userId])
  return <section className="creator-dashboard"><div className="creator-heading"><div><span className="eyebrow">{text('ESPACE CRÉATEUR','CREATOR SPACE')}</span><h1>{text('Votre tableau de bord','Your dashboard')}</h1></div><button className="likora-primary" onClick={()=>navigate('/creator/publish')}>{text('Créer une publication','Create a post')} <PlusSquare size={17}/></button></div>{loadError&&<div className="form-error" role="alert">{text('Certaines statistiques n’ont pas pu être chargées','Some statistics could not be loaded')}: {loadError}</div>}<div className="creator-kpis"><article><span>{text('Likes reçus','Likes received')}</span><strong>{likes}</strong><small>{text('Interactions actives','Active interactions')}</small></article><article><span>{text('Commentaires','Comments')}</span><strong>{comments}</strong><small>{text('Nouveaux commentaires','New comments')}</small></article><article><span>{text('Abonnés','Followers')}</span><strong>{followers}</strong><small>{text('Communauté active','Active community')}</small></article><article><span>{text('Solde disponible','Available balance')}</span><strong>{formatFCFA(available)} FCFA</strong><small>{text('Prêt à être retiré','Ready to withdraw')}</small></article></div><div className="creator-chart-grid"><div className="creator-chart-card"><div className="section-row"><div><span className="eyebrow">{text('PERFORMANCE','PERFORMANCE')}</span><h2>{text('Interactions sur 30 jours','Interactions over 30 days')}</h2></div></div><AdminLineChart values={chart}/></div><div className="creator-top-card"><span className="eyebrow">{text('PUBLICATIONS','POSTS')}</span><h2>{text('Activité récente','Recent activity')}</h2>{posts.slice(0,4).map(post=><div key={String(post.id)}><Clapperboard/><div><strong>{String(post.status||'published')}</strong><small>{post.created_at?new Date(String(post.created_at)).toLocaleDateString(lang==='fr'?'fr-FR':'en-US'):''}</small></div></div>)}</div></div></section>
}

function CreatorStats(){
  const text=useText()
  const userId=useCreatorAuth()
  const [period,setPeriod]=useState(30)
  const [rows,setRows]=useState<Record<string,unknown>[]>([])
  useEffect(()=>{
    if(!supabaseConfigured||!userId)return
    supabase.from('wallet_transactions').select('*').eq('wallet_owner',userId).gte('created_at',new Date(Date.now()-period*86400000).toISOString()).order('created_at',{ascending:true}).then(({data})=>setRows((data||[]) as Record<string,unknown>[]))
  },[userId,period])
  const revenueRows=rows.filter(row=>String(row.category||'').includes('revenue'))
  const revenue=revenueRows.reduce((sum,row)=>sum+Number(row.amount||0),0)
  const chartBuckets=Array.from({length:period<=7?7:period<=15?15:30},()=>0)
  revenueRows.forEach(row=>{
    const age=Math.floor((Date.now()-new Date(String(row.created_at)).getTime())/86400000)
    const index=chartBuckets.length-1-age
    if(index>=0&&index<chartBuckets.length)chartBuckets[index]+=Number(row.amount||0)/1000
  })
  function exportReport(){
    const csv=['date,category,amount_fcfa',...rows.map(row=>`${row.created_at?new Date(String(row.created_at)).toISOString():''},${row.category||''},${formatFCFA(Number(row.amount||0))}`)].join('\n')
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}))
    const anchor=document.createElement('a');anchor.href=url;anchor.download=`likora-performance-${period}j.csv`;anchor.click();URL.revokeObjectURL(url)
  }
  return <section className="creator-stats"><div className="creator-heading"><div><span className="eyebrow">{text('PERFORMANCE','PERFORMANCE')}</span><h1>{text('Statistiques créateur','Creator analytics')}</h1></div><button className="likora-primary" onClick={exportReport}>{text('Télécharger le rapport','Download report')} <ReceiptText size={17}/></button></div><div className="stats-period"><button className={period===7?'active':''} onClick={()=>setPeriod(7)}>{text('7 jours','7 days')}</button><button className={period===15?'active':''} onClick={()=>setPeriod(15)}>{text('15 jours','15 days')}</button><button className={period===30?'active':''} onClick={()=>setPeriod(30)}>{text('30 jours','30 days')}</button></div><div className="creator-kpis"><article><span>{text('Revenus bruts','Gross revenue')}</span><strong>{formatFCFA(revenue)} FCFA</strong></article><article><span>{text('Likes reçus','Likes received')}</span><strong>{rows.filter(row=>String(row.category||'').includes('like')).length}</strong></article><article><span>{text('Commentaires','Comments')}</span><strong>{rows.filter(row=>String(row.category||'').includes('comment')).length}</strong></article><article><span>{text('Période','Period')}</span><strong>{period} {text('jours','days')}</strong></article></div><div className="creator-chart-card"><div className="section-row"><div><span className="eyebrow">{text('ÉVOLUTION','TREND')}</span><h2>{text(`Revenus sur ${period} jours`,`Revenue over ${period} days`)}</h2></div></div><AdminLineChart values={chartBuckets}/></div></section>
}

function CreatorRevenue(){
  const text=useText()
  const {lang}=useAppLanguage()
  const userId=useCreatorAuth()
  const [wallet,setWallet]=useState<Record<string,unknown>>({})
  const [ledger,setLedger]=useState<Record<string,unknown>[]>([])
  useEffect(()=>{
    if(!supabaseConfigured||!userId)return
    Promise.all([
      supabase.from('wallets').select('*').eq('user_id',userId).maybeSingle(),
      supabase.from('wallet_transactions').select('*').eq('wallet_owner',userId).order('created_at',{ascending:false}).limit(100),
    ]).then(([walletResult,ledgerResult])=>{
      setWallet(walletResult.data||{});setLedger((ledgerResult.data||[]) as Record<string,unknown>[])
    })
  },[userId])
  const available=Number(wallet.creator_available_millieme||0)
  const blocked=Number(wallet.creator_blocked_millieme||wallet.blocked_balance||0)
  const revenues=ledger.filter(row=>String(row.category||'').includes('creator_')).reduce((sum,row)=>sum+Number(row.amount||0),0)
  return <section className="creator-revenue"><div className="creator-heading"><div><span className="eyebrow">{text('REVENUS CRÉATEUR','CREATOR EARNINGS')}</span><h1>{text('Portefeuille & gains','Wallet & earnings')}</h1></div></div><div className="creator-kpis"><article><span>{text('Total accumulé','Total earned')}</span><strong>{formatFCFA(revenues)} FCFA</strong></article><article><span>{text('Disponible','Available')}</span><strong>{formatFCFA(available)} FCFA</strong></article><article><span>{text('Bloqué pour retrait','Blocked for withdrawal')}</span><strong>{formatFCFA(blocked)} FCFA</strong></article><article><span>{text('Retrait minimum','Minimum withdrawal')}</span><strong>10 000 FCFA</strong></article></div><div className="creator-revenue-history"><div className="section-row"><h2>{text('Historique des revenus','Earnings history')}</h2></div>{ledger.filter(row=>String(row.category||'').includes('revenue')).length===0?<div className="creator-empty"><Coins/><h2>{text('Aucun revenu pour le moment','No earnings yet')}</h2></div>:<div className="wallet-timeline">{ledger.filter(row=>String(row.category||'').includes('revenue')).map(row=><article key={String(row.id)}><span className="wallet-direction credit">{text('Revenu','Earning')}</span><div><strong>{String(row.category||'').replaceAll('_',' ')}</strong><small>{row.created_at?new Date(String(row.created_at)).toLocaleString(lang==='fr'?'fr-FR':'en-US'):''}</small></div><strong>+{formatFCFA(Number(row.amount||0))} FCFA</strong></article>)}</div>}</div></section>
}

function CreatorWithdrawals(){
  const text=useText()
  const {lang}=useAppLanguage()
  const userId=useCreatorAuth()
  const [available,setAvailable]=useState(0)
  const [rows,setRows]=useState<Record<string,unknown>[]>([])
  const [amount,setAmount]=useState(10000)
  const [message,setMessage]=useState('')
  const [saving,setSaving]=useState(false)
  async function load(){
    if(!supabaseConfigured||!userId)return
    const [walletResult,withdrawResult]=await Promise.all([
      supabase.from('wallets').select('creator_available_millieme,available_balance').eq('user_id',userId).maybeSingle(),
      supabase.from('withdrawal_requests').select('*').eq('creator_id',userId).order('created_at',{ascending:false}),
    ])
    setAvailable(Number(walletResult.data?.creator_available_millieme||walletResult.data?.available_balance||0))
    setRows((withdrawResult.data||[]) as Record<string,unknown>[])
  }
  useEffect(()=>{load()},[userId])
  async function requestWithdrawal(){
    if(!supabaseConfigured||!userId)return
    if(amount*1000<10000000){setMessage(text('Le montant minimum est de 10 000 FCFA.','The minimum withdrawal is 10,000 FCFA.'));return}
    if(amount*1000>available){setMessage(text('Solde disponible insuffisant.','Insufficient available balance.'));return}
    setSaving(true)
    const {error}=await supabase.rpc('request_withdrawal',{p_request:crypto.randomUUID(),p_amount:amount*1000})
    setSaving(false)
    if(error){setMessage(error.message);return}
    setMessage(text('Demande envoyée. Traitement estimé entre 1 h et 72 h.','Request submitted. Processing is estimated between 1 and 72 hours.'))
    load()
  }
  return <section className="creator-withdrawals"><div className="creator-heading"><div><span className="eyebrow">{text('RETRAITS','WITHDRAWALS')}</span><h1>{text('Retirer vos revenus','Withdraw earnings')}</h1></div></div><div className="creator-kpis"><article><span>{text('Disponible','Available')}</span><strong>{formatFCFA(available)} FCFA</strong></article><article><span>{text('Minimum','Minimum')}</span><strong>10 000 FCFA</strong></article><article><span>{text('Délai indicatif','Estimated timeframe')}</span><strong>{text('1 h à 72 h','1–72 hours')}</strong></article></div><div className="withdrawal-form"><label>{text('Montant du retrait','Withdrawal amount')}<input type="number" min={10000} step={500} value={amount} onChange={event=>setAmount(Number(event.target.value))}/></label>{message&&<div className="form-error">{message}</div>}<button className="likora-primary" disabled={saving} onClick={requestWithdrawal}>{saving?text('Envoi...','Submitting...'):text('Demander un retrait','Request withdrawal')}</button></div><div className="creator-revenue-history"><div className="section-row"><h2>{text('Historique des retraits','Withdrawal history')}</h2></div>{rows.length===0?<div className="creator-empty"><Banknote/><h2>{text('Aucune demande','No requests')}</h2></div>:<div className="admin-data-list">{rows.map(row=><article key={String(row.id)}><div className="admin-record-main"><span className={`status-dot ${String(row.status)}`}>{String(row.status)}</span><h3>{formatFCFA(Number(row.amount||0))} FCFA</h3><small>{row.created_at?new Date(String(row.created_at)).toLocaleString(lang==='fr'?'fr-FR':'en-US'):''}</small></div></article>)}</div>}</div></section>
}

function CreatorSubscription({creatorPlus=false}:{creatorPlus?:boolean}){
  const text=useText()
  const {lang}=useAppLanguage()
  const userId=useCreatorAuth()
  const [subscription,setSubscription]=useState<Record<string,unknown>|null>(null)
  const [revenue,setRevenue]=useState(0)
  useEffect(()=>{
    if(!supabaseConfigured||!userId)return
    Promise.all([
      supabase.from('creator_subscriptions').select('*').eq('user_id',userId).order('ends_at',{ascending:false}).limit(1).maybeSingle(),
      supabase.from('wallet_transactions').select('amount').eq('wallet_owner',userId).like('category','creator_%'),
    ]).then(([subscriptionResult,revenueResult])=>{
      setSubscription(subscriptionResult.data as Record<string,unknown>|null)
      setRevenue((revenueResult.data||[]).reduce((sum,row)=>sum+Number(row.amount||0),0))
    })
  },[userId])
  const plan=creatorPlus||subscription?.plan_id==='creator_plus'?'creator_plus':'creator'
  const quota=plan==='creator_plus'?30:15
  const price=plan==='creator_plus'?5000000:2500000
  const days=subscription?.ends_at?Math.max(0,Math.ceil((new Date(String(subscription.ends_at)).getTime()-Date.now())/86400000)):0
  const difference=revenue-price
  const expiryLabel=subscription?.ends_at
    ?`${text('Expire le','Expires')} ${new Date(String(subscription.ends_at)).toLocaleDateString(lang==='fr'?'fr-FR':'en-US')}`
    :text('Aucune date active','No active subscription')
  return <section className="creator-subscription"><div className="creator-heading"><div><span className="eyebrow">{text('MON ABONNEMENT','MY SUBSCRIPTION')}</span><h1>{plan==='creator_plus'?text('Créateur Plus','Creator Plus'):text('Créateur','Creator')}</h1></div></div><div className="subscription-hero"><div><span>{text('Jours restants','Days remaining')}</span><strong>{days}</strong><small>{expiryLabel}</small></div><div><span>{text('Publications par mois','Posts per month')}</span><strong>{quota}</strong><small>{text('Tous les formats · quota inclus','All formats · included quota')}</small></div></div><div className="subscription-comparison"><article><span>{text('Abonnement payé','Subscription paid')}</span><strong>{formatFCFA(price)} FCFA</strong></article><article><span>{text('Revenus générés','Revenue generated')}</span><strong>{formatFCFA(revenue)} FCFA</strong></article><article><span>{text('Écart','Difference')}</span><strong>{difference>=0?'+' : ''}{formatFCFA(difference)} FCFA</strong></article></div></section>
}

function CreatorCommunity(){
  const text=useText()
  const {lang}=useAppLanguage()
  const userId=useCreatorAuth()
  const [followers,setFollowers]=useState<Record<string,unknown>[]>([])
  useEffect(()=>{
    if(!supabaseConfigured||!userId)return
    supabase.from('follows').select('follower_id,created_at').eq('creator_id',userId).order('created_at',{ascending:false}).then(async ({data})=>{
      const rows=(data||[]) as Record<string,unknown>[];setFollowers(rows)
    })
  },[userId])
  return <section className="creator-community"><div className="creator-heading"><div><span className="eyebrow">{text('COMMUNAUTÉ','COMMUNITY')}</span><h1>{followers.length} {text('abonné(s)','followers')}</h1></div></div>{followers.length===0?<div className="creator-empty"><Users/><h2>{text('Aucun abonné pour le moment','No followers yet')}</h2></div>:<div className="creator-community-grid">{followers.map(row=><article key={String(row.follower_id)}><div className="community-avatar"><UserRound/></div><h3>{text('Membre LIKORA','LIKORA member')}</h3><span>{row.created_at?new Date(String(row.created_at)).toLocaleDateString(lang==='fr'?'fr-FR':'en-US'):''}</span></article>)}</div>}</section>
}

function CreatorSettings(){
  const userId=useCreatorAuth()
  const [profile,setProfile]=useState<Record<string,unknown>>({})
  const [avatarHistory,setAvatarHistory]=useState<Record<string,unknown>[]>([])
  const [active,setActive]=useState<'profile'|'privacy'|'notifications'|'security'|'language'>('profile')
  const [saving,setSaving]=useState(false)
  const [message,setMessage]=useState('')
  const [avatarPreview,setAvatarPreview]=useState('')
  const {lang,setLang}=useAppLanguage()
  useEffect(()=>{
    if(!supabaseConfigured||!userId)return
    supabase.from('profiles').select('full_name,username,bio,avatar_url,locale').eq('id',userId).maybeSingle().then(({data})=>{
      setProfile(data||{})
      const localAvatar=localStorage.getItem(`likora_avatar_${userId}`)||localStorage.getItem('likora_local_avatar')
      setAvatarPreview(String(data?.avatar_url||localAvatar||''))
      if(data?.locale==='fr'||data?.locale==='en')setLang(data.locale)
    })
    supabase.from('profile_avatar_history').select('id,avatar_url,created_at').eq('profile_id',userId).order('created_at',{ascending:false}).limit(12).then(({data})=>{
      setAvatarHistory((data||[]) as Record<string,unknown>[])
    })
  },[userId,setLang])
  async function save(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault();if(!supabaseConfigured||!userId)return
    setSaving(true);setMessage('')
    const data=new FormData(event.currentTarget)
    const selected=String(data.get('locale')||lang)
    const {error}=await supabase.from('profiles').update({
      full_name:data.get('full_name'),
      username:data.get('username'),
      bio:data.get('bio'),
      locale:selected,
      avatar_url:avatarPreview||null,
    }).eq('id',userId)
    setSaving(false)
    if(error){setMessage(error.message);return}
    setProfile(previous=>({...previous,full_name:data.get('full_name'),username:data.get('username'),bio:data.get('bio'),locale:selected,avatar_url:avatarPreview}))
    setLang(selected==='en'?'en':'fr')
    setMessage(lang==='en'?'Changes saved.':'Modifications enregistrées.')
  }
  async function uploadAvatar(file?:File){
    if(!file)return
    if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5242880){setMessage('Format JPG, PNG ou WEBP, 5 Mo maximum.');return}
    const previewUrl=await fileToDataUrl(file)
    setAvatarPreview(previewUrl)
    setProfile(previous=>({...previous,avatar_url:previewUrl}))
    try{localStorage.setItem(`likora_avatar_${userId||'local'}`,previewUrl);localStorage.setItem('likora_local_avatar',previewUrl)}catch{}
    window.dispatchEvent(new CustomEvent('likora-avatar-change',{detail:{url:previewUrl}}))
    if(!supabaseConfigured){
      setMessage(lang==='en'?'Photo preview ready. Configure Supabase to publish it.':'Aperçu prêt. Configurez Supabase pour publier la photo.')
      return
    }
    if(!userId)return
    setSaving(true);setMessage('')
    const path=`avatars/${userId}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,'_')}`
    const upload=await supabase.storage.from('post-media').upload(path,file,{contentType:file.type,upsert:true,cacheControl:'3600'})
    if(upload.error){setMessage(upload.error.message);setSaving(false);return}
    const {data}=supabase.storage.from('post-media').getPublicUrl(path)
    const publicUrl=`${data.publicUrl}?v=${Date.now()}`
    const {error}=await supabase.from('profiles').update({avatar_url:publicUrl}).eq('id',userId)
    setSaving(false)
    if(error){setMessage(error.message);return}
    setAvatarPreview(publicUrl)
    setProfile(previous=>({...previous,avatar_url:publicUrl}))
    setMessage(lang==='en'?'Profile photo updated.':'Photo de profil mise à jour.')
  }
  const settings=[
    ['profile','Profil',UserRound],
    ['privacy','Confidentialité',ShieldCheck],
    ['notifications','Notifications',Bell],
    ['security','Sécurité',ShieldAlert],
    ['language','Langue',Globe2],
  ] as const
  const labels=lang==='fr'
    ?{eyebrow:'MON COMPTE',title:'Paramètres créateur',profileTitle:'Informations du profil',save:'Enregistrer'}
    :{eyebrow:'MY ACCOUNT',title:'Creator settings',profileTitle:'Profile information',save:'Save'}
  return <section className="creator-settings settings-page">
    <div className="settings-heading"><span className="eyebrow">{labels.eyebrow}</span><h1>{labels.title}</h1></div>
    <div className="settings-layout">
      <aside>{settings.map(([key,label,Icon])=>{
        const IconCmp=Icon as typeof UserRound
        const translated=lang==='fr'?label:(key==='profile'?'Profile':key==='privacy'?'Privacy':key==='notifications'?'Notifications':key==='security'?'Security':'Language')
        return <button type="button" key={key} className={active===key?'active':''} onClick={()=>{setActive(key);setMessage('')}}><IconCmp size={18}/>{translated}</button>
      })}</aside>
      <div className="settings-panel">
        {active==='profile'&&<form onSubmit={save}>
          <h2>{labels.profileTitle}</h2>
          <div className="creator-avatar-setting"><div>{avatarPreview?<img src={avatarPreview} alt="Photo de profil"/>:<UserRound/>}<label title={lang==='fr'?'Changer la photo':'Change photo'}><Upload/><input type="file" accept="image/jpeg,image/png,image/webp" onChange={event=>uploadAvatar(event.target.files?.[0])}/></label></div><span>{lang==='fr'?'JPG, PNG ou WEBP · 5 Mo maximum':'JPG, PNG or WEBP · 5 MB maximum'}</span></div>
          <label>{lang==='fr'?'Nom complet':'Full name'}<input name="full_name" defaultValue={String(profile.full_name||'')}/></label>
          <label>{lang==='fr'?'Nom d’utilisateur':'Username'}<input name="username" defaultValue={String(profile.username||'')}/></label>
          <label>{lang==='fr'?'Biographie':'Bio'}<textarea name="bio" rows={4} defaultValue={String(profile.bio||'')}/></label>
          <input type="hidden" name="locale" value={lang}/>
          {message&&<div className="form-error">{message}</div>}
          <button className="likora-primary" disabled={saving}>{saving?(lang==='fr'?'Enregistrement...':'Saving...'):labels.save}</button>
          {avatarHistory.length>0&&<div className="avatar-history"><h3>{lang==='fr'?'Historique des photos':'Photo history'}</h3><div>{avatarHistory.map((item,index)=><button type="button" key={String(item.id)} onClick={()=>setAvatarPreview(String(item.avatar_url))}><img src={String(item.avatar_url)} alt={`${lang==='fr'?'Photo':'Photo'} ${index+1}`} onError={event=>{event.currentTarget.style.display='none'}}/><span>{item.created_at?new Date(String(item.created_at)).toLocaleDateString(lang==='fr'?'fr-FR':'en-US',{day:'numeric',month:'short',year:'numeric'}):''}</span></button>)}</div></div>}
        </form>}
        {active==='privacy'&&<div className="settings-option-list"><h2>{lang==='fr'?'Confidentialité':'Privacy'}</h2>{(lang==='fr'?['Compte privé','Autoriser les mentions','Afficher mon activité']:['Private account','Allow mentions','Show my activity']).map((label,index)=><label className="setting-toggle" key={label}><span><strong>{label}</strong><small>{index===0?(lang==='fr'?'Contrôlez qui peut voir votre profil.':'Control who can view your profile.'):(lang==='fr'?'Option de confidentialité LIKORA.':'LIKORA privacy option.')}</small></span><input type="checkbox" defaultChecked={index===0}/><i/></label>)}</div>}
        {active==='notifications'&&<div className="settings-option-list"><h2>{lang==='fr'?'Notifications':'Notifications'}</h2>{(lang==='fr'?['Nouveaux likes','Nouveaux commentaires','Nouveaux abonnés','Paiements validés','Retraits']:['New likes','New comments','New followers','Validated payments','Withdrawals']).map(label=><label className="setting-toggle" key={label}><span><strong>{label}</strong><small>{lang==='fr'?'Recevoir une notification pour cette activité.':'Receive a notification for this activity.'}</small></span><input type="checkbox" defaultChecked={true}/><i/></label>)}</div>}
        {active==='security'&&<div className="settings-option-list"><h2>{lang==='fr'?'Sécurité':'Security'}</h2><div className="security-row"><div><strong>{lang==='fr'?'Mot de passe':'Password'}</strong><small>{lang==='fr'?'Modifiez votre mot de passe via un lien sécurisé.':'Change your password through a secure link.'}</small></div><button type="button" className="likora-secondary" onClick={async()=>{if(supabaseConfigured){const {data:{user}}=await supabase.auth.getUser();if(user?.email)await supabase.auth.resetPasswordForEmail(user.email)}}}>{lang==='fr'?'Modifier':'Change'}</button></div><label className="setting-toggle"><span><strong>{lang==='fr'?'Authentification par e-mail':'Email authentication'}</strong><small>{lang==='fr'?'Confirmer les opérations sensibles.':'Confirm sensitive actions.'}</small></span><input type="checkbox" defaultChecked/><i/></label></div>}
        {active==='language'&&<div className="language-settings"><h2>{lang==='fr'?'Langue de l’application':'Application language'}</h2><p>{lang==='fr'?'Choisissez la langue utilisée sur tout LIKORA.':'Choose the language used across LIKORA.'}</p><button type="button" className={lang==='fr'?'active':''} onClick={()=>setLang('fr')}><span>🇫🇷</span><div><strong>Français</strong><small>Langue actuelle</small></div></button><button type="button" className={lang==='en'?'active':''} onClick={()=>setLang('en')}><span>🇬🇧</span><div><strong>English</strong><small>Current language</small></div></button></div>}
        {message&&active==='profile'&&<div className="form-error">{message}</div>}
      </div>
    </div>
  </section>
}

function CreatorPublish({creatorPlus=false}:{creatorPlus?:boolean}){
  const text=useText()
  const {lang}=useAppLanguage()
  const userId=useCreatorAuth()
  const [posts,setPosts]=useState<Record<string,unknown>[]>([])
  const [subscription,setSubscription]=useState<Record<string,unknown>|null>(null)
  const [formOpen,setFormOpen]=useState(false)
  const [message,setMessage]=useState('')
  const [saving,setSaving]=useState(false)
  const [contentType,setContentType]=useState<'text'|'photo'|'video'|'music'>('text')
  const [mediaFile,setMediaFile]=useState<File|null>(null)
  const [thumbnailFile,setThumbnailFile]=useState<File|null>(null)
  const [mediaPreview,setMediaPreview]=useState('')
  const [thumbnailPreview,setThumbnailPreview]=useState('')
  useEffect(()=>{
    if(!mediaFile){setMediaPreview('');return}
    const url=URL.createObjectURL(mediaFile)
    setMediaPreview(url)
    return ()=>URL.revokeObjectURL(url)
  },[mediaFile])
  useEffect(()=>{
    if(!thumbnailFile){setThumbnailPreview('');return}
    const url=URL.createObjectURL(thumbnailFile)
    setThumbnailPreview(url)
    return ()=>URL.revokeObjectURL(url)
  },[thumbnailFile])
  async function load(){
    if(!supabaseConfigured||!userId)return
    const [postResult,subscriptionResult]=await Promise.all([
      supabase.from('posts').select('*').eq('creator_id',userId).order('created_at',{ascending:false}),
      supabase.from('creator_subscriptions').select('*').eq('user_id',userId).order('ends_at',{ascending:false}).limit(1).maybeSingle(),
    ])
    setPosts((postResult.data||[]) as Record<string,unknown>[]);setSubscription(subscriptionResult.data as Record<string,unknown>|null)
  }
  useEffect(()=>{load()},[userId])
  const monthStart=new Date();monthStart.setUTCDate(1);monthStart.setUTCHours(0,0,0,0)
  const monthlyCount=posts.filter(post=>post.status!=='deleted'&&post.created_at&&new Date(String(post.created_at))>=monthStart).length
  const quota=creatorPlus||subscription?.plan_id==='creator_plus'?30:subscription?.plan_id==='creator'?15:0
  async function submitPost(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault();if(!supabaseConfigured||!userId)return
    if(quota===0){setMessage(text('Un abonnement créateur actif est nécessaire pour publier.','An active creator subscription is required to publish.'));return}
    if(monthlyCount>=quota){setMessage(text(`Votre quota mensuel de ${quota} publications est atteint, tous formats confondus.`,`Your monthly quota of ${quota} posts across all formats has been reached.`));return}
    if(contentType==='photo'&&!mediaFile){setMessage(text('Ajoutez une photo pour cette publication.','Add a photo to this post.'));return}
    if(contentType==='video'&&!mediaFile){setMessage(text('Ajoutez une vidéo pour cette publication.','Add a video to this post.'));return}
    if(contentType==='music'&&!mediaFile){setMessage(text('Ajoutez un fichier audio pour cette publication.','Add an audio file to this post.'));return}
    if(mediaFile){
      const photoValid=contentType==='photo'&&mediaFile.type.startsWith('image/')&&['image/jpeg','image/png','image/webp'].includes(mediaFile.type)&&mediaFile.size<=20*1024*1024
      const videoValid=contentType==='video'&&mediaFile.type.startsWith('video/')&&mediaFile.size<=100*1024*1024
      const musicValid=contentType==='music'&&['audio/mpeg','audio/mp3','audio/wav','audio/ogg','audio/aac','audio/mp4'].includes(mediaFile.type)&&mediaFile.size<=50*1024*1024
      if(!photoValid&&!videoValid&&!musicValid){setMessage(text('Format ou taille du média non conforme.','The media format or file size is not supported.'));return}
    }
    setSaving(true)
    const data=new FormData(event.currentTarget)
    const {data:created,error}=await supabase.from('posts').insert({creator_id:userId,content_type:contentType,title:String(data.get('title')),body:String(data.get('body')),category:String(data.get('category')),status:'published'}).select('id').single()
    setSaving(false)
    if(error){setMessage(error.message.includes('CREATOR_PUBLICATION_QUOTA_REACHED')?text(`Votre quota mensuel de ${quota} publications est atteint, tous formats confondus.`,`Your monthly quota of ${quota} posts across all formats has been reached.`):error.message);return}
    if(created?.id&&mediaFile){
      const safeName=mediaFile.name.replace(/[^a-zA-Z0-9._-]/g,'_')
      const mediaPath=`posts/${userId}/${created.id}/${Date.now()}-${safeName}`
      const upload=await supabase.storage.from('post-media').upload(mediaPath,mediaFile,{contentType:mediaFile.type,upsert:false})
      if(upload.error){setMessage(upload.error.message);return}
      await supabase.from('post_media').insert({post_id:created.id,kind:contentType,storage_path:mediaPath,mime_type:mediaFile.type,size_bytes:mediaFile.size,thumbnail:false})
      if(thumbnailFile&&thumbnailFile.type.startsWith('image/')&&thumbnailFile.size<=10*1024*1024){
        const thumbName=thumbnailFile.name.replace(/[^a-zA-Z0-9._-]/g,'_')
        const thumbPath=`posts/${userId}/${created.id}/thumbnail-${Date.now()}-${thumbName}`
        const thumbUpload=await supabase.storage.from('post-media').upload(thumbPath,thumbnailFile,{contentType:thumbnailFile.type,upsert:false})
        if(!thumbUpload.error){
          await supabase.from('post_media').insert({post_id:created.id,kind:'thumbnail',storage_path:thumbPath,mime_type:thumbnailFile.type,size_bytes:thumbnailFile.size,thumbnail:true})
        }
      }
    }
    setMessage(text('Publication créée.','Post created.'));setFormOpen(false);load()
  }
  async function deletePost(id:unknown){
    if(!window.confirm('Supprimer définitivement cette publication ?'))return
    await supabase.from('posts').delete().eq('id',id)
    setPosts(current=>current.filter(post=>post.id!==id))
  }
  return <section className="creator-publications">
    <div className="creator-heading"><div><span className="eyebrow">{text('MES PUBLICATIONS','MY POSTS')}</span><h1>{text('Gestion du contenu','Content management')}</h1></div><button className="likora-primary" onClick={()=>{setFormOpen(value=>!value);setMessage('')}}>{formOpen?text('Fermer','Close'):text('Nouvelle publication','New post')}<PlusSquare size={17}/></button></div>
    <div className="creator-quota"><div><span>{text('Publications ce mois (tous formats)','Posts this month (all formats)')}</span><strong>{monthlyCount} / {quota||'—'}</strong></div><div className="quota-track"><i style={{width:`${quota?Math.min(monthlyCount/quota*100,100):0}%`}}/></div></div>
    {formOpen&&<form className="creator-post-form" onSubmit={submitPost}>
      <label>{text('Titre','Title')}<input name="title" required placeholder={text('Titre de la publication','Post title')}/></label>
      <label>{text('Type de publication','Post type')}
        <select name="content_type" value={contentType} onChange={event=>{setContentType(event.target.value as typeof contentType);setMediaFile(null);setThumbnailFile(null);setMessage('')}}>
          <option value="text">{text('Texte','Text')}</option><option value="photo">{text('Photo','Photo')}</option><option value="video">{text('Vidéo','Video')}</option><option value="music">{text('Musique','Music')}</option>
        </select>
      </label>
      <label>{text('Catégorie','Category')}<input name="category" placeholder={text('Musique, photographie, humour...','Music, photography, comedy...')}/></label>
      <label>{text('Description','Description')}<textarea name="body" rows={5} placeholder={text('Décrivez votre création','Describe your creation')}/></label>
      {contentType!== 'text'&&<div className="creator-media-upload">
        <label className="creator-media-drop">
          {contentType==='photo'?text('Ajouter une photographie','Add a photo'):contentType==='video'?text('Ajouter une vidéo','Add a video'):text('Ajouter un fichier musical','Add an audio file')}
          <input
            type="file"
            accept={contentType==='photo'?'image/jpeg,image/png,image/webp':contentType==='video'?'video/mp4,video/webm,video/quicktime':'audio/mpeg,audio/mp3,audio/wav,audio/ogg,audio/aac,audio/mp4'}
            onChange={event=>setMediaFile(event.target.files?.[0]||null)}
          />
          <span>{mediaFile?.name||text('Cliquez pour sélectionner un fichier','Click to select a file')}</span>
          <small>{contentType==='photo'?text('JPG, PNG ou WEBP · 20 Mo maximum','JPG, PNG, or WEBP · 20 MB maximum'):contentType==='video'?text('MP4, WEBM ou MOV · 100 Mo maximum','MP4, WEBM, or MOV · 100 MB maximum'):text('MP3, WAV, OGG ou AAC · 50 Mo maximum','MP3, WAV, OGG, or AAC · 50 MB maximum')}</small>
        </label>
        {mediaPreview&&<div className="creator-media-preview">
          {contentType==='photo'?<img src={mediaPreview} alt="Aperçu"/>:contentType==='video'?<video src={mediaPreview} controls/>:<audio src={mediaPreview} controls/>}
        </div>}
      </div>}
      {(contentType==='photo'||contentType==='video')&&<label className="creator-thumbnail-upload">{text('Miniature optionnelle','Optional thumbnail')}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={event=>setThumbnailFile(event.target.files?.[0]||null)}/><span>{thumbnailPreview?<img src={thumbnailPreview} alt={text('Miniature','Thumbnail')}/>:text('Ajouter une miniature JPG, PNG ou WEBP','Add a JPG, PNG, or WEBP thumbnail')}</span></label>}
      {message&&<div className="form-error">{message}</div>}
      <button className="likora-primary" disabled={saving}>{saving?text('Téléversement...','Uploading...'):text('Publier','Publish')}</button>
    </form>}
    <div className="creator-post-grid">{posts.length===0?<div className="creator-empty"><Clapperboard/><h2>{text('Aucune publication','No posts')}</h2><p>{text('Votre premier contenu apparaîtra ici.','Your first post will appear here.')}</p></div>:posts.map(post=><article key={String(post.id)}><div className="creator-post-preview"><Clapperboard/><span>{String(post.content_type)}</span></div><div><span className={`status-dot ${String(post.status||'published')}`}>{String(post.status||'published')}</span><h3>{String(post.title||text('Sans titre','Untitled'))}</h3><p>{String(post.body||'')}</p><small>{post.created_at?new Date(String(post.created_at)).toLocaleString(lang==='fr'?'fr-FR':'en-US'):''}</small></div><button className="creator-delete" onClick={()=>deletePost(post.id)}>{text('Supprimer','Delete')}</button></article>)}</div>
  </section>
}

function AdminLineChart({values}:{values:number[]}){
  const width=700,height=220,pad=24
  const max=Math.max(...values,1)
  const points=values.map((value,index)=>{
    const x=pad+(index/(Math.max(values.length-1,1)))*(width-pad*2)
    const y=height-pad-(value/max)*(height-pad*2)
    return `${x},${y}`
  }).join(' ')
  return <div className="admin-line-chart"><svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Graphique évolutif"><defs><linearGradient id="likoraChart" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#D5AD62" stopOpacity=".38"/><stop offset="1" stopColor="#D5AD62" stopOpacity=".02"/></linearGradient></defs>{[1,2,3,4].map(index=><line key={index} x1={pad} x2={width-pad} y1={pad+(index*(height-pad*2)/4)} y2={pad+(index*(height-pad*2)/4)} stroke="#dfd5d1" strokeWidth="1"/>)}<polygon points={`${pad},${height-pad} ${points} ${width-pad},${height-pad}`} fill="url(#likoraChart)"/><polyline points={points} fill="none" stroke="#741D35" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/></svg></div>
}

function ContactAdminMessages({rows}:{rows:Record<string,unknown>[]}) {
  const text=useText()
  const {lang}=useAppLanguage()
  const [selected,setSelected]=useState<Record<string,unknown>|null>(rows[0]||null)
  const [reply,setReply]=useState('')
  const [sent,setSent]=useState('')
  useEffect(()=>{if(!selected&&rows[0])setSelected(rows[0])},[rows,selected])
  async function sendReply(){
    if(!selected||!reply.trim())return
    if(!supabaseConfigured)return
    const {data:{user}}=await supabase.auth.getUser()
    const {error}=await supabase.from('contact_replies').insert({message_id:selected.id,recipient_email:selected.email,body:reply,status:'draft',replied_by:user?.id||null})
    if(error){setSent(`${text('Échec de l’enregistrement','Could not save draft')}: ${error.message}`);return}
    setSent(text('Brouillon enregistré. LIKORA n’envoie pas encore les e-mails : utilisez « Ouvrir le client mail » pour envoyer la réponse.','Draft saved. LIKORA does not send emails yet. Use “Open email client” to send the reply.'))
  }
  return <div className="admin-messages-layout"><div className="admin-message-list">{rows.map(row=><button className={selected?.id===row.id?'active':''} key={String(row.id)} onClick={()=>{setSelected(row);setSent('')}}><strong>{String(row.full_name||text('Utilisateur','User'))}</strong><span>{String(row.subject||text('Sans objet','No subject'))}</span><small>{row.created_at?new Date(String(row.created_at)).toLocaleString(lang==='fr'?'fr-FR':'en-US'):''}</small></button>)}</div><div className="admin-message-detail">{selected?<><div><span className="eyebrow">{text('MESSAGE REÇU','INCOMING MESSAGE')}</span><h2>{String(selected.subject||text('Sans objet','No subject'))}</h2><p><strong>{text('De :','From:')}</strong> {String(selected.full_name||'')} · {String(selected.email||'')}</p></div><div className="admin-message-body">{String(selected.message||'')}</div><textarea value={reply} onChange={event=>setReply(event.target.value)} placeholder={text('Écrire une réponse...','Write a reply...')} rows={5}/><div className="admin-message-actions"><button className="likora-primary" onClick={sendReply}>{text('Enregistrer le brouillon','Save draft')}</button>{typeof selected.email==='string'&&<a className="likora-secondary" href={`mailto:${selected.email}`}>{text('Ouvrir le client mail','Open email client')}</a>}</div>{sent&&<p className={sent.startsWith(text('Échec de l’enregistrement','Could not save draft'))?'form-error':'admin-success'}>{sent}</p>}</>:<div className="admin-empty"><Mail/><h2>{text('Sélectionnez un message','Select a message')}</h2></div>}</div></div>
}

function PlatformRevenueCards({stats}:{stats:Record<string,number>}){
  const text=useText()
  const amount=(key:string)=>stats[key]===undefined?'—':`${formatFCFA(stats[key])} FCFA`
  const items=[
    ['accountActivationRevenue',text('Activation membre · paiement unique','Member activation · one-time payment')],
    ['creatorRevenue',text('Abonnements Créateur','Creator subscriptions')],
    ['creatorPlusRevenue',text('Abonnements Créateur Plus','Creator Plus subscriptions')],
    ['likeCommission',text('Commission sur les likes · 10 %','Like commission · 10%')],
    ['commentCommission',text('Commission sur les commentaires · 10 %','Comment commission · 10%')],
    ['commissionRevenue',text('Total des commissions · 10 %','Total commissions · 10%')],
  ] as const
  return <section className="platform-revenue">
    <div className="section-row"><div><span className="eyebrow">{text('REVENUS DE LA PLATEFORME','PLATFORM REVENUE')}</span><h2>{text('Solde et détail des revenus','Revenue balance and breakdown')}</h2></div></div>
    <div className="platform-revenue-grid">
      <article className="platform-revenue-total"><span>{text('Solde cumulé des revenus LIKORA','LIKORA cumulative revenue balance')}</span><strong>{amount('platformRevenue')}</strong><small>{text('Paiements validés et commissions enregistrées · hors recharges de portefeuille','Approved payments and recorded commissions · excludes wallet top-ups')}</small></article>
      {items.map(([key,label])=><article key={key}><span>{label}</span><strong>{amount(key)}</strong></article>)}
    </div>
  </section>
}

function AdminRouteArea(){
  const text=useText()
  const {lang}=useAppLanguage()
  const location=useLocation()
  const [query,setQuery]=useState('')
  const [rows,setRows]=useState<Record<string,unknown>[]>([])
  const [loading,setLoading]=useState(true)
  const [view,setView]=useState<'grid'|'circle'|'list'>('grid')
  const [stats,setStats]=useState<Record<string,number>>({})
  const [chart,setChart]=useState<number[]>([])
  const [loadError,setLoadError]=useState('')
  const [actionMessage,setActionMessage]=useState('')
  const [workingPayment,setWorkingPayment]=useState<string|null>(null)
  const segment=location.pathname.split('/').filter(Boolean)[1]||''
  const tableMap:Record<string,{title:string;table:string;search:string[];empty:string}>={
    users:{title:text('Utilisateurs','Users'),table:'profiles',search:['full_name','username','status'],empty:text('Aucun utilisateur enregistré.','No registered users.')},
    creators:{title:text('Créateurs','Creators'),table:'profiles',search:['full_name','username','status'],empty:text('Aucun créateur enregistré.','No registered creators.')},
    posts:{title:text('Modération des publications','Post moderation'),table:'posts',search:['title','body','category','status'],empty:text('Aucune publication à modérer.','No posts to moderate.')},
    subscriptions:{title:text('Abonnements','Subscriptions'),table:'creator_subscriptions',search:['status','plan_id'],empty:text('Aucun abonnement enregistré.','No subscriptions recorded.')},
    payments:{title:text('Paiements manuels','Manual payments'),table:'payment_requests',search:['status','provider','transaction_number','kind'],empty:text('Aucune demande de paiement.','No payment requests.')},
    recharges:{title:text('Recharges numériques','Wallet top-ups'),table:'payment_requests',search:['status','provider','transaction_number'],empty:text('Aucune recharge enregistrée.','No top-ups recorded.')},
    activations:{title:text('Validation des comptes','Account approvals'),table:'payment_requests',search:['status','provider','transaction_number','full_name','username'],empty:text('Aucune demande d’activation.','No activation requests.')},
    withdrawals:{title:text('Demandes de retrait','Withdrawal requests'),table:'withdrawal_requests',search:['status','payment_reference'],empty:text('Aucune demande de retrait.','No withdrawal requests.')},
    transactions:{title:text('Journal des transactions','Transaction log'),table:'wallet_transactions',search:['category','direction','reference_type','idempotency_key'],empty:text('Aucune transaction enregistrée.','No transactions recorded.')},
    reports:{title:text('Signalements','Reports'),table:'reports',search:['reason','status'],empty:text('Aucun signalement.','No reports.')},
    moderation:{title:text('Modération','Moderation'),table:'reports',search:['reason','status'],empty:text('Aucun élément à modérer.','Nothing to moderate.')},
    messages:{title:text('Messages de contact','Contact messages'),table:'contact_messages',search:['full_name','email','subject','status'],empty:text('Aucun message reçu.','No messages received.')},
    stats:{title:text('Statistiques globales','Global statistics'),table:'wallet_transactions',search:['category','direction'],empty:text('Aucune statistique.','No statistics.')},
  }
  const config=segment&&tableMap[segment]?tableMap[segment]:{title:text('Vue générale','Overview'),table:'profiles',search:['full_name','username'],empty:text('Aucune donnée.','No data.')}

  async function loadOverview(){
    if(!supabaseConfigured){setLoadError(text('Connexion à Supabase indisponible.','Supabase connection is unavailable.'));return}
    try {
    const [profiles,posts,payments,subscriptions,withdrawals,transactions,contacts,revenueSummaryResult]=await Promise.all([
      supabase.from('profiles').select('id,status,created_at'),
      supabase.from('posts').select('id,status,created_at'),
      supabase.from('payment_requests').select('id,status,kind,amount,created_at'),
      supabase.from('creator_subscriptions').select('id,status,plan_id,ends_at'),
      supabase.from('withdrawal_requests').select('id,status,amount,created_at'),
      supabase.from('wallet_transactions').select('id,amount,direction,category,created_at'),
      supabase.from('contact_messages').select('id,status,created_at'),
      supabase.rpc('get_platform_revenue_summary'),
    ])
    const queryError=profiles.error||posts.error||payments.error||subscriptions.error||withdrawals.error||transactions.error||contacts.error||revenueSummaryResult.error
    if(queryError){setLoadError(queryError.message);return}
    const profileRows=profiles.data||[],postRows=posts.data||[],paymentRows=payments.data||[],subscriptionRows=subscriptions.data||[],withdrawalRows=withdrawals.data||[],transactionRows=transactions.data||[],contactRows=contacts.data||[]
    const revenueSummary=((revenueSummaryResult.data||[]) as Array<{
      account_activation_revenue:number
      creator_subscription_revenue:number
      creator_plus_subscription_revenue:number
      like_commission_revenue:number
      comment_commission_revenue:number
      total_commission_revenue:number
      total_platform_revenue:number
    }>)[0]
    if(!revenueSummary){setLoadError(text('Le résumé financier est indisponible.','The financial summary is unavailable.'));return}
    setStats({
      users:profileRows.length,active:profileRows.filter(row=>row.status==='active').length,pending:profileRows.filter(row=>row.status==='pending').length,
      posts:postRows.length,postsPending:postRows.filter(row=>row.status==='pending').length,payments:paymentRows.filter(row=>row.status==='pending').length,
      recharges:paymentRows.filter(row=>row.kind==='wallet_recharge').reduce((sum,row)=>sum+Number(row.amount||0),0),
      subscriptions:subscriptionRows.filter(row=>row.status==='active').length,withdrawals:withdrawalRows.filter(row=>row.status==='pending').length,
      transactions:transactionRows.length,contacts:contactRows.filter(row=>row.status==='unread').length,
      accountActivationRevenue:Number(revenueSummary.account_activation_revenue),
      creatorRevenue:Number(revenueSummary.creator_subscription_revenue),
      creatorPlusRevenue:Number(revenueSummary.creator_plus_subscription_revenue),
      likeCommission:Number(revenueSummary.like_commission_revenue),
      commentCommission:Number(revenueSummary.comment_commission_revenue),
      commissionRevenue:Number(revenueSummary.total_commission_revenue),
      platformRevenue:Number(revenueSummary.total_platform_revenue),
    })
    const buckets=Array.from({length:30},()=>0)
    profileRows.forEach(row=>{
      if(!row.created_at)return
      const age=Math.floor((Date.now()-new Date(row.created_at).getTime())/86400000)
      if(age>=0&&age<30)buckets[29-age]+=1
    })
    let running=0
    setChart(buckets.map(value=>{running+=value;return running}))
    } catch(error) {
      setLoadError(error instanceof Error?error.message:text('Une erreur inattendue est survenue.','An unexpected error occurred.'))
    }
  }

  useEffect(()=>{
    setLoading(true)
    setLoadError('')
    if(!segment||segment==='stats'){void loadOverview();setRows([]);setLoading(false);return}
    if(!supabaseConfigured){setRows([]);setLoading(false);return}
    if(segment==='users'||segment==='creators'){
      const expectedRole=segment==='creators'?'creator':'user'
      Promise.all([
        supabase.from('profiles').select('*').order('created_at',{ascending:false}),
        supabase.from('user_roles').select('user_id').eq('role',expectedRole),
      ]).then(([profilesResult,rolesResult])=>{
        if(profilesResult.error||rolesResult.error){
          setRows([])
          setLoadError((profilesResult.error||rolesResult.error)?.message||text('Impossible de charger les comptes.','Could not load accounts.'))
        }else{
          const roleUserIds=new Set((rolesResult.data||[]).map(row=>row.user_id))
          setRows((profilesResult.data||[]).filter(profile=>roleUserIds.has(profile.id)) as Record<string,unknown>[])
        }
        setLoading(false)
      })
      return
    }
    if(segment==='activations'){
      Promise.all([
        supabase.from('payment_requests').select('*').in('kind',['account_activation','creator_subscription','creator_plus_subscription']).order('created_at',{ascending:false}).limit(500),
        supabase.from('profiles').select('id,full_name,username,created_at,status').eq('status','pending').order('created_at',{ascending:false}).limit(500),
      ]).then(([paymentsResult,profilesResult])=>{
        if(paymentsResult.error||profilesResult.error){
          setRows([])
          setLoadError((paymentsResult.error||profilesResult.error)?.message||text('Impossible de charger les demandes.','Could not load requests.'))
        }else{
          const paymentRows=paymentsResult.data||[]
          const profileIdsWithRequests=new Set(paymentRows.map(row=>row.user_id))
          const unsubmittedProfiles=(profilesResult.data||[])
            .filter(profile=>!profileIdsWithRequests.has(profile.id))
            .map(profile=>({
              id:`profile-${profile.id}`,
              user_id:profile.id,
              full_name:profile.full_name,
              username:profile.username,
              created_at:profile.created_at,
              status:'pending',
              _record_type:'profile_waiting_for_payment',
            }))
          setRows([
            ...paymentRows.filter(row=>row.status==='pending'),
            ...unsubmittedProfiles,
          ].sort((a,b)=>new Date(String(b.created_at||0)).getTime()-new Date(String(a.created_at||0)).getTime()) as Record<string,unknown>[])
        }
        setLoading(false)
      })
      return
    }
    let request=supabase.from(config.table).select('*')
    if(segment==='recharges')request=request.eq('kind','wallet_recharge')
    request.order('created_at',{ascending:false}).limit(100).then(({data,error})=>{
      if(error){setRows([]);setLoadError(error.message)}
      else setRows(data as Record<string,unknown>[]||[])
      setLoading(false)
    })
  },[segment,config.table,text])

  async function actionUpdate(table:string,id:unknown,values:Record<string,unknown>,success:string){
    if(!supabaseConfigured)return
    setActionMessage('')
    const {error}=await supabase.from(table).update(values).eq('id',id)
    if(error){setActionMessage(`${text('Échec de la mise à jour','Update failed')}: ${error.message}`);return}
    setRows(current=>current.map(row=>row.id===id?{...row,...values}:row))
    setActionMessage(success)
  }
  async function deleteRow(table:string,id:unknown){
    if(!supabaseConfigured||!window.confirm(text('Confirmer la suppression définitive ?','Confirm permanent deletion?')))return
    const {error}=await supabase.from(table).delete().eq('id',id)
    if(error){setActionMessage(`${text('Échec de la suppression','Deletion failed')}: ${error.message}`);return}
    setRows(current=>current.filter(row=>row.id!==id))
    setActionMessage('Élément supprimé.')
  }
  async function validatePayment(id:unknown,decision:'validated'|'rejected'){
    if(!supabaseConfigured)return
    setWorkingPayment(String(id))
    setActionMessage('')
    const {error}=await supabase.rpc('validate_payment',{p_payment:id,p_decision:decision,p_reason:decision==='rejected'?text('Refusé après vérification administrative','Rejected after administrative review'):null})
    setWorkingPayment(null)
    if(error){setActionMessage(`${text('La décision n’a pas été enregistrée','The decision could not be saved')}: ${error.message}`);return}
    setRows(current=>segment==='activations'
      ?current.filter(row=>row.id!==id)
      :current.map(row=>row.id===id?{...row,status:decision==='validated'?'validated':'rejected'}:row))
    setActionMessage(decision==='validated'?text('Paiement validé. Le compte ou l’abonnement est activé.','Payment approved. The account or subscription is active.'):text('Paiement refusé.','Payment rejected.'))
  }
  async function openProof(path:unknown){
    if(!supabaseConfigured||typeof path!=='string')return
    const {data,error}=await supabase.storage.from('payment-proofs').createSignedUrl(path,600)
    if(error){setActionMessage(`${text('Impossible d’ouvrir le justificatif','Could not open receipt')}: ${error.message}`);return}
    if(data?.signedUrl)window.open(data.signedUrl,'_blank','noopener,noreferrer')
  }
  async function exportCSV(){
    if(!rows.length){
      if(!Object.keys(stats).length)return
      const csv=['indicateur,valeur',...Object.entries(stats).map(([key,value])=>`"${key}",${value}`)].join('\n')
      const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}))
      const anchor=document.createElement('a');anchor.href=url;anchor.download=`likora-rapport-${new Date().toISOString().slice(0,10)}.csv`;anchor.click();URL.revokeObjectURL(url)
      return
    }
    const keys=Object.keys(rows[0])
    const csv=[keys.join(','),...rows.map(row=>keys.map(key=>`"${String(row[key]??'').replaceAll('"','""')}"`).join(','))].join('\n')
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}))
    const anchor=document.createElement('a');anchor.href=url;anchor.download=`likora-${segment||'rapport'}-${new Date().toISOString().slice(0,10)}.csv`;anchor.click();URL.revokeObjectURL(url)
  }
  const filtered=rows.filter(row=>config.search.some(field=>String(row[field]??'').toLowerCase().includes(query.toLowerCase())))
  if(!segment){
    return <section className="admin-overview">
      <div className="admin-route-header"><div><span className="eyebrow">{text('CENTRE DE PILOTAGE','ADMIN CONTROL CENTER')}</span><h1>{text('Vue générale','Overview')}</h1></div><button className="likora-primary" onClick={exportCSV}>{text('Exporter le rapport','Export report')}</button></div>
      {loadError&&<div className="form-error" role="alert">{text('Impossible de charger le tableau de bord','Could not load the dashboard')}: {loadError}</div>}
      <PlatformRevenueCards stats={stats}/>
      <div className="metric-grid admin overview-metrics">{[[text('Utilisateurs inscrits','Registered users'),String(stats.users||0)],[text('Utilisateurs actifs','Active users'),String(stats.active||0)],[text('Comptes en attente','Pending accounts'),String(stats.pending||0)],[text('Publications','Posts'),String(stats.posts||0)],[text('Paiements en attente','Pending payments'),String(stats.payments||0)],[text('Abonnements actifs','Active subscriptions'),String(stats.subscriptions||0)],[text('Retraits en attente','Pending withdrawals'),String(stats.withdrawals||0)],[text('Messages non lus','Unread messages'),String(stats.contacts||0)]].map(([label,value])=><article key={label}><span>{label}</span><strong>{value}</strong></article>)}</div>
      <div className="admin-chart-card"><div className="section-row"><div><span className="eyebrow">{text('CROISSANCE SUR 30 JOURS','30-DAY GROWTH')}</span><h2>{text('Utilisateurs cumulés','Total users')}</h2></div><strong>{stats.users||0} {text('au total','total')}</strong></div><AdminLineChart values={chart.length?chart:[0]}/></div>
    </section>
  }
  if(segment==='stats'){
    return <section className="admin-overview">
      <div className="admin-route-header"><div><span className="eyebrow">{text('RÉSUMÉ GLOBAL','GLOBAL SUMMARY')}</span><h1>{text('Statistiques','Statistics')}</h1></div><button className="likora-primary" onClick={exportCSV}>{text('Télécharger le rapport','Download report')}</button></div>
      {loadError&&<div className="form-error" role="alert">{text('Impossible de charger le tableau de bord','Could not load the dashboard')}: {loadError}</div>}
      <PlatformRevenueCards stats={stats}/>
      <div className="metric-grid admin overview-metrics">{[[text('Utilisateurs inscrits','Registered users'),String(stats.users||0)],[text('Utilisateurs actifs','Active users'),String(stats.active||0)],[text('Publications','Posts'),String(stats.posts||0)],[text('Abonnements actifs','Active subscriptions'),String(stats.subscriptions||0)],[text('Paiements en attente','Pending payments'),String(stats.payments||0)],[text('Recharges validées','Approved top-ups'),`${stats.recharges||0} FCFA`],[text('Retraits en attente','Pending withdrawals'),String(stats.withdrawals||0)],[text('Transactions','Transactions'),String(stats.transactions||0)]].map(([label,value])=><article key={label}><span>{label}</span><strong>{value}</strong></article>)}</div>
      <div className="admin-chart-card"><div className="section-row"><div><span className="eyebrow">{text('ÉVOLUTION','TREND')}</span><h2>{text('Activité de la plateforme','Platform activity')}</h2></div></div><AdminLineChart values={chart.length?chart:[0]}/></div>
    </section>
  }
  return <section className="admin-route-page"><div className="admin-route-header"><div><span className="eyebrow">{text('ADMINISTRATION LIKORA','LIKORA ADMIN')}</span><h1>{config.title}</h1></div><div className="admin-header-actions"><div className="admin-search"><Search/><input value={query} onChange={event=>setQuery(event.target.value)} placeholder={text('Rechercher...','Search...')}/></div>{segment==='transactions'&&<button className="likora-primary" onClick={exportCSV}>{text('Exporter CSV','Export CSV')}</button>}</div></div>
    {actionMessage&&<div className={actionMessage.startsWith(text('Échec','Failed'))||actionMessage.startsWith(text('La décision','The decision'))||actionMessage.startsWith(text('Impossible','Could not'))?'form-error':'admin-success'} role="status">{actionMessage}</div>}
    {loadError&&<div className="form-error" role="alert">{text('Impossible de charger ces données','Could not load this data')}: {loadError}</div>}
    {(segment==='users'||segment==='creators')&&<><div className="metric-grid admin user-kpis"><article><span>{text('Total des utilisateurs','Total users')}</span><strong>{rows.length}</strong></article><article><span>{text('Comptes actifs','Active accounts')}</span><strong>{rows.filter(row=>row.status==='active').length}</strong></article><article><span>{text('Comptes en attente','Pending accounts')}</span><strong>{rows.filter(row=>row.status==='pending').length}</strong></article><article><span>{text('Inscrits sur 30 jours','Joined in 30 days')}</span><strong>{rows.filter(row=>row.created_at&&Date.now()-new Date(String(row.created_at)).getTime()<30*86400000).length}</strong></article></div><div className="admin-chart-card compact"><div className="section-row"><h2>{text('Croissance des utilisateurs','User growth')}</h2><strong>{text('30 jours','30 days')}</strong></div><AdminLineChart values={chart.length?chart:[0]}/></div><div className="admin-view-toolbar"><span>{filtered.length} {text('compte(s)','account(s)')}</span><div className="view-switch"><button className={view==='grid'?'active':''} onClick={()=>setView('grid')} title={text('Grille','Grid')}><div className="grid-icon"/></button><button className={view==='circle'?'active':''} onClick={()=>setView('circle')} title={text('Cercles','Circles')}><Users size={16}/></button><button className={view==='list'?'active':''} onClick={()=>setView('list')} title={text('Liste','List')}><ReceiptText size={16}/></button></div></div></>}
    <div className={`admin-content-card ${segment==='users'||segment==='creators'?'with-cards':''}`}>
      {loading?<div className="admin-loading">{text('Chargement des données...','Loading data...')}</div>:filtered.length===0?<div className="admin-empty"><Clapperboard/><h2>{config.empty}</h2><p>{text('Cette vue sera alimentée dès que les données seront disponibles dans Supabase.','This view will populate when data is available in Supabase.')}</p></div>:segment==='users'||segment==='creators'?
        <div className={`admin-user-view ${view}`}>{filtered.map(row=><article key={String(row.id)}><img src={typeof row.avatar_url==='string'&&row.avatar_url?row.avatar_url:''} alt={String(row.full_name||row.username||text('Utilisateur','User'))} onError={event=>{event.currentTarget.style.display='none'}}/><div className="admin-user-fallback"><UserRound/></div><div className="admin-user-info"><h3>{String(row.full_name||row.username||text('Membre LIKORA','LIKORA member'))}</h3><p>@{String(row.username||'membre')}</p><span className={`status-dot ${String(row.status)}`}>{String(row.status||'pending')}</span></div><div className="admin-user-actions"><button onClick={()=>actionUpdate('profiles',row.id,{status:'active'},text('Compte activé','Account activated'))}>{text('Activer','Activate')}</button><button onClick={()=>actionUpdate('profiles',row.id,{status:'suspended'},text('Compte suspendu','Account suspended'))}>{text('Suspendre','Suspend')}</button><button className="danger" onClick={()=>actionUpdate('profiles',row.id,{status:'banned'},text('Compte banni','Account banned'))}>{text('Bannir','Ban')}</button><button className="danger" onClick={()=>deleteRow('profiles',row.id)}>{text('Supprimer','Delete')}</button></div></article>)}</div>
      :segment==='posts'||segment==='reports'||segment==='moderation'?
        <div className="admin-data-list">{filtered.map(row=><article key={String(row.id)}><div className="admin-record-main"><span className={`status-dot ${String(row.status||'pending')}`}>{String(row.status||'pending')}</span><h3>{String(row.title||row.reason||text('Publication','Post'))}</h3><p>{String(row.body||row.reason||text('Aucune description.','No description.'))}</p><small>{row.created_at?new Date(String(row.created_at)).toLocaleString(lang==='fr'?'fr-FR':'en-US'):''}</small></div><div className="admin-record-actions">{segment==='posts'&&<><button onClick={()=>actionUpdate('posts',row.id,{status:'published'},text('Publication remise en ligne','Post published'))}>{text('Publier','Publish')}</button><button onClick={()=>actionUpdate('posts',row.id,{status:'pending'},text('Publication mise en attente','Post marked pending'))}>{text('Mettre en attente','Mark pending')}</button><button className="danger" onClick={()=>deleteRow('posts',row.id)}>{text('Supprimer','Delete')}</button></>}{segment==='reports'||segment==='moderation'?<><button onClick={()=>actionUpdate('reports',row.id,{status:'resolved'},text('Signalement résolu','Report resolved'))}>{text('Résoudre','Resolve')}</button><button onClick={()=>actionUpdate('reports',row.id,{status:'reviewing'},text('Signalement en examen','Report under review'))}>{text('Examiner','Review')}</button><button className="danger" onClick={()=>deleteRow('reports',row.id)}>{text('Supprimer','Delete')}</button></>:null}</div></article>)}</div>
      :segment==='payments'||segment==='recharges'||segment==='activations'?
        <div className="admin-data-list payment-list">{filtered.map(row=>row._record_type==='profile_waiting_for_payment'?
          <article key={String(row.id)}><div className="payment-proof"><UserRound/></div><div className="admin-record-main"><span className="status-dot pending">{text('En attente','Pending')}</span><h3>{String(row.full_name||text('Nouveau compte','New account'))}</h3><p>@{String(row.username||'—')} · {text('Justificatif de paiement non soumis','Payment receipt not submitted')}</p><small>{row.created_at?new Date(String(row.created_at)).toLocaleString(lang==='fr'?'fr-FR':'en-US'):''}</small></div><div className="admin-record-actions"><span>{text('Validation impossible sans justificatif','Cannot approve without a receipt')}</span></div></article>
          :<article key={String(row.id)}><div className="payment-proof">{typeof row.proof_path==='string'&&row.proof_path?<button onClick={()=>openProof(row.proof_path)}><Upload/>{text('Voir le reçu','View receipt')}</button>:<Upload/>}</div><div className="admin-record-main"><span className={`status-dot ${String(row.status)}`}>{String(row.status)}</span><h3>{String(row.kind||text('Paiement','Payment'))} · {formatFCFA(Number(row.amount||0))} FCFA</h3><p>{String(row.provider||'—')} · {String(row.transaction_number||text('Sans numéro de transaction','No transaction number'))}</p><small>{row.created_at?new Date(String(row.created_at)).toLocaleString(lang==='fr'?'fr-FR':'en-US'):''}</small></div><div className="admin-record-actions"><button disabled={row.status!=='pending'||workingPayment===String(row.id)} onClick={()=>validatePayment(row.id,'validated')}>{workingPayment===String(row.id)?text('Traitement...','Processing...'):text('Valider','Approve')}</button><button className="danger" disabled={row.status!=='pending'||workingPayment===String(row.id)} onClick={()=>validatePayment(row.id,'rejected')}>{text('Refuser','Reject')}</button></div></article>)}</div>
      :segment==='withdrawals'?
        <div className="admin-data-list">{filtered.map(row=><article key={String(row.id)}><div className="admin-record-main"><span className={`status-dot ${String(row.status)}`}>{String(row.status)}</span><h3>{Number(row.amount||0)} FCFA</h3><p>{text('Créateur :','Creator:')} {String(row.creator_id||'—')}</p><small>{row.created_at?new Date(String(row.created_at)).toLocaleString(lang==='fr'?'fr-FR':'en-US'):''}</small></div><div className="admin-record-actions"><button onClick={()=>actionUpdate('withdrawal_requests',row.id,{status:'validated',decided_at:new Date().toISOString()},text('Retrait validé','Withdrawal approved'))}>{text('Valider','Approve')}</button><button onClick={()=>actionUpdate('withdrawal_requests',row.id,{status:'processing'},text('Retrait en cours','Withdrawal processing'))}>{text('Traiter','Process')}</button><button className="danger" onClick={()=>actionUpdate('withdrawal_requests',row.id,{status:'rejected',decided_at:new Date().toISOString()},text('Retrait refusé','Withdrawal rejected'))}>{text('Refuser','Reject')}</button></div></article>)}</div>
      :segment==='subscriptions'?
        <div className="subscription-admin"><div className="metric-grid admin"><article><span>{text('Abonnements actifs','Active subscriptions')}</span><strong>{filtered.filter(row=>row.status==='active').length}</strong></article><article><span>{text('Créateur','Creator')}</span><strong>{filtered.filter(row=>row.plan_id==='creator').length}</strong></article><article><span>{text('Créateur Plus','Creator Plus')}</span><strong>{filtered.filter(row=>row.plan_id==='creator_plus').length}</strong></article><article><span>{text('Expirent bientôt','Expiring soon')}</span><strong>{filtered.filter(row=>row.ends_at&&new Date(String(row.ends_at)).getTime()-Date.now()<7*86400000).length}</strong></article></div><div className="admin-data-list">{filtered.map(row=><article key={String(row.id)}><div className="admin-record-main"><span className={`status-dot ${String(row.status)}`}>{String(row.status)}</span><h3>{String(row.plan_id==='creator_plus'?text('Créateur Plus','Creator Plus'):text('Créateur','Creator'))}</h3><p>{text('Expire le','Expires')} {row.ends_at?new Date(String(row.ends_at)).toLocaleDateString(lang==='fr'?'fr-FR':'en-US'):''}</p></div><div className="admin-record-actions"><button onClick={()=>actionUpdate('creator_subscriptions',row.id,{status:'active'},text('Abonnement activé','Subscription activated'))}>{text('Activer','Activate')}</button><button className="danger" onClick={()=>actionUpdate('creator_subscriptions',row.id,{status:'expired'},text('Abonnement expiré','Subscription expired'))}>{text('Expirer','Expire')}</button></div></article>)}</div></div>
      :segment==='messages'?
        <ContactAdminMessages rows={filtered}/>
      :<div className="admin-table-wrap"><table><thead><tr>{Object.keys(filtered[0]||{}).slice(0,8).map(key=><th key={key}>{key.replaceAll('_',' ')}</th>)}</tr></thead><tbody>{filtered.map((row,index)=><tr key={String(row.id||index)}>{Object.keys(filtered[0]||{}).slice(0,8).map(key=><td key={key}>{row[key]==null?'—':String(row[key])}</td>)}</tr>)}</tbody></table></div>}
    </div>
  </section>
}

function AdminVisualSettings(){
  const text=useText()
  const [saving,setSaving]=useState(false)
  const [message,setMessage]=useState('')
  const [whatsapp,setWhatsapp]=useState('05 325 93 84')
  const [mtn,setMtn]=useState('06 587 80 29')
  const [airtel,setAirtel]=useState('05 325 93 84')
  const [adminName,setAdminName]=useState('Administrateur LIKORA')
  const [adminAvatar,setAdminAvatar]=useState('')
  const fields=[
    ['hero_image',text('Image principale','Hero image')],
    ['auth_image',text('Image connexion / inscription','Sign-in / sign-up image')],
    ['creator_image_1',text('Créateur 1','Creator 1')],
    ['creator_image_2',text('Créateur 2','Creator 2')],
    ['creator_image_3',text('Créateur 3','Creator 3')],
  ] as const
  const [values,setValues]=useState<Record<string,string>>({})
  useEffect(()=>{
    if(!supabaseConfigured)return
    supabase.from('platform_settings').select('key,value_json').in('key',[...fields.map(([key])=>key),'whatsapp_number','mtn_number','airtel_number']).then(({data})=>{
      setValues(Object.fromEntries((data||[]).filter(item=>item.key!=='whatsapp_number').map(item=>[item.key,(item.value_json as {value:string}).value||''])))
      const whatsappRow=(data||[]).find(item=>item.key==='whatsapp_number')
      const mtnRow=(data||[]).find(item=>item.key==='mtn_number')
      const airtelRow=(data||[]).find(item=>item.key==='airtel_number')
      if(whatsappRow)setWhatsapp((whatsappRow.value_json as {value:string}).value||'05 325 93 84')
      if(mtnRow)setMtn((mtnRow.value_json as {value:string}).value||'06 587 80 29')
      if(airtelRow)setAirtel((airtelRow.value_json as {value:string}).value||'05 325 93 84')
    })
    supabase.auth.getUser().then(({data})=>{
      if(!data.user)return
      supabase.from('profiles').select('full_name,avatar_url').eq('id',data.user.id).maybeSingle().then(({data:profile})=>{
        if(profile){setAdminName(profile.full_name||'Administrateur LIKORA');setAdminAvatar(profile.avatar_url||'')}
      })
    })
  },[])
  async function uploadImage(key:string,file?:File){
    if(!file)return
    setSaving(true);setMessage('')
    if(!supabaseConfigured){setMessage(text('Configurez Supabase avant de modifier les visuels.','Configure Supabase before editing visuals.'));setSaving(false);return}
    const path=`visuals/${key}-${Date.now()}-${file.name}`
    const upload=await supabase.storage.from('post-media').upload(path,file,{contentType:file.type,upsert:true})
    if(upload.error){setMessage(upload.error.message);setSaving(false);return}
    const {data}=supabase.storage.from('post-media').getPublicUrl(path)
    setValues(previous=>({...previous,[key]:data.publicUrl}))
    setSaving(false)
  }
  async function uploadAdminAvatar(file?:File){
    if(!file)return
    let previewUrl=''
    try{previewUrl=await fileToDataUrl(file)}catch{return}
    setAdminAvatar(previewUrl)
    try{localStorage.setItem('likora_admin_avatar',previewUrl)}catch{}
    window.dispatchEvent(new CustomEvent('likora-avatar-change',{detail:{url:previewUrl}}))
    if(!supabaseConfigured){setMessage(text('Aperçu prêt. Configurez Supabase pour publier la photo.','Preview ready. Configure Supabase to publish the photo.'));return}
    setSaving(true)
    const {data:{user}}=await supabase.auth.getUser()
    if(!user){setSaving(false);return}
    const path=`avatars/${user.id}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,'_')}`
    const upload=await supabase.storage.from('post-media').upload(path,file,{contentType:file.type,upsert:true})
    if(upload.error){setMessage(upload.error.message);setSaving(false);return}
    const {data}=supabase.storage.from('post-media').getPublicUrl(path)
    await supabase.from('profiles').update({full_name:adminName,avatar_url:data.publicUrl}).eq('id',user.id)
    setAdminAvatar(data.publicUrl);setSaving(false);setMessage('Profil administrateur enregistré.')
  }
  async function save(){
    if(!supabaseConfigured){setMessage(text('Configurez Supabase avant d’enregistrer.','Configure Supabase before saving.'));return}
    setSaving(true)
    const {data:{user}}=await supabase.auth.getUser()
    if(user)await supabase.from('profiles').update({full_name:adminName,avatar_url:adminAvatar}).eq('id',user.id)
    const rows=[
      ...fields.map(([key])=>({key,value_json:{value:values[key]||''}})),
      {key:'whatsapp_number',value_json:{value:whatsapp}},
      {key:'mtn_number',value_json:{value:mtn}},
      {key:'airtel_number',value_json:{value:airtel}},
    ]
    const {error}=await supabase.from('platform_settings').upsert(rows,{onConflict:'key'})
    setSaving(false)
    setMessage(error?error.message:text('Visuels enregistrés avec succès.','Settings saved successfully.'))
  }
  return <section className="admin-settings">
    <div className="page-title"><div><span className="eyebrow">{text('PARAMÈTRES ADMINISTRATEUR','ADMIN SETTINGS')}</span><h1>{text('Configuration LIKORA','LIKORA configuration')}</h1></div></div>
    <div className="admin-profile-setting"><div className="admin-avatar-preview">{adminAvatar?<img src={adminAvatar} alt={text('Profil administrateur','Administrator profile')}/>:<UserRound/>}<label><Upload/><input type="file" accept="image/jpeg,image/png,image/webp" onChange={event=>uploadAdminAvatar(event.target.files?.[0])}/></label></div><div><label>{text('Nom affiché administrateur','Administrator display name')}<input value={adminName} onChange={event=>setAdminName(event.target.value)}/></label></div></div>
    <p className="admin-settings-lead">{text('Configurez les numéros officiels, les identifiants de transaction et les visuels publics.','Configure official numbers, transaction details, and public visuals.')}</p>
    <div className="admin-settings-grid-wide">
      <div className="admin-number-setting"><div><strong>{text('WhatsApp officiel','Official WhatsApp')}</strong><span>{text('Affiché sur la page Contact.','Shown on the Contact page.')}</span></div><input value={whatsapp} onChange={event=>setWhatsapp(event.target.value)} placeholder="05 325 93 84"/></div>
      <div className="admin-number-setting"><div><strong>{text('Numéro MTN Mobile Money','MTN Mobile Money number')}</strong><span>{text('Numéro de réception des paiements.','Payment receiving number.')}</span></div><input value={mtn} onChange={event=>setMtn(event.target.value)} placeholder="06 587 80 29"/></div>
      <div className="admin-number-setting"><div><strong>{text('Numéro Airtel Money','Airtel Money number')}</strong><span>{text('Numéro de réception des paiements.','Payment receiving number.')}</span></div><input value={airtel} onChange={event=>setAirtel(event.target.value)} placeholder="05 325 93 84"/></div>
    </div>
    <h2 className="admin-section-title">{text('Visuels de la plateforme','Platform visuals')}</h2>
    <div className="visual-settings-grid">{fields.map(([key,label])=><article key={key}><div className="visual-preview">{values[key]?<img src={values[key]} alt={label}/>:<div><Upload/><span>{text('Aucune image','No image')}</span></div>}</div><div className="visual-settings-copy"><strong>{label}</strong><label className="upload-setting">{text('Choisir une image','Choose an image')}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={event=>uploadImage(key,event.target.files?.[0])}/></label></div></article>)}</div>
    {message&&<div className="form-error">{message}</div>}
    <button className="btn gold" onClick={save} disabled={saving}>{saving?text('Enregistrement...','Saving...'):text('Enregistrer tous les paramètres','Save all settings')}</button>
  </section>
}

type PaymentKind='account_activation'|'creator_subscription'|'creator_plus_subscription'
type PendingPayment={id:string;kind:PaymentKind;status:string;rejection_reason:string|null}

function activationTarget(kind:PaymentKind){
  return kind==='creator_plus_subscription'?'/creator-plus':kind==='creator_subscription'?'/creator':'/app'
}

function ActivationRequired({kind,request,onValidated}:{kind:PaymentKind;request:PendingPayment|null;onValidated:()=>void}){
  const text=useText()
  const [paymentOpen,setPaymentOpen]=useState(false)
  const [pollError,setPollError]=useState('')
  const [payment,setPayment]=useState(request)
  const navigate=useNavigate()
  const amount=kind==='creator_plus_subscription'?5000:kind==='creator_subscription'?2500:500
  useEffect(()=>setPayment(request),[request])
  useEffect(()=>{
    if(!payment||payment.status!=='pending'||!supabaseConfigured)return
    let active=true
    const check=async()=>{
      const {data,error}=await supabase.from('payment_requests').select('status,rejection_reason').eq('id',payment.id).maybeSingle()
      if(!active)return
      if(error){setPollError(`${text('Vérification momentanément indisponible','Status check temporarily unavailable')}: ${error.message}`);return}
      if(!data)return
      setPollError('')
      if(data.status==='validated'){
        onValidated()
        navigate(activationTarget(kind),{replace:true})
      }else if(data.status==='rejected'){
        setPayment({...payment,status:'rejected',rejection_reason:data.rejection_reason})
      }
    }
    void check()
    const timer=window.setInterval(()=>void check(),3000)
    return ()=>{active=false;window.clearInterval(timer)}
  },[payment,payment?.id,payment?.status,kind,navigate,onValidated,text])
  const waiting=payment?.status==='pending'
  return <PublicLayout><section className="payment-success activation-required">
    <span className="eyebrow">{text('ACCÈS EN ATTENTE','ACCESS PENDING')}</span>
    <h1>{text('Votre compte n’est pas encore activé','Your account is not activated yet')}</h1>
    <p>{waiting?text('Votre justificatif est en cours de vérification. L’espace choisi s’ouvrira automatiquement après validation par l’administrateur.','Your receipt is being reviewed. Your selected space will open automatically after administrator approval.'):text('Pour continuer, soumettez votre paiement et attendez sa validation par l’administrateur.','To continue, submit your payment and wait for administrator approval.')}</p>
    {pollError&&<div className="form-error" role="status">{pollError}</div>}
    {payment?.status==='rejected'&&payment.rejection_reason&&<div className="form-error">{payment.rejection_reason}</div>}
    {waiting?<small className="manual-validation-delay">{text('Demande en attente · vérification automatique','Request pending · automatic status checks')}</small>:<button className="btn gold" onClick={()=>setPaymentOpen(true)}>{payment?.status==='rejected'?text('Soumettre un nouveau justificatif','Submit a new receipt'):text('Effectuer le paiement','Make payment')}</button>}
    {paymentOpen&&<ManualPaymentModal kind={kind} amount={amount} onClose={()=>setPaymentOpen(false)} onRequestCreated={requestId=>setPayment({id:requestId,kind,status:'pending',rejection_reason:null})} onSubmitted={()=>{onValidated();navigate(activationTarget(kind),{replace:true})}}/>}
  </section></PublicLayout>
}

function ProtectedApp({admin=false,creator=false,creatorPlus=false}:{admin?:boolean,creator?:boolean,creatorPlus?:boolean}){
  const text=useText()
  const [loading,setLoading]=useState(true)
  const [gate,setGate]=useState<'active'|'pending'|'blocked'|'not_admin'|'not_creator'|'creator_redirect'|'creator_plus_redirect'|'guest'|'error'>('active')
  const [gateMessage,setGateMessage]=useState('')
  const [paymentKind,setPaymentKind]=useState<PaymentKind>('account_activation')
  const [pendingPayment,setPendingPayment]=useState<PendingPayment|null>(null)
  const [refreshKey,setRefreshKey]=useState(0)
  useEffect(()=>{
    let active=true
    if(!supabaseConfigured){setGate('error');setGateMessage(text('Supabase n’est pas configuré. Contactez l’administrateur du site.','Supabase is not configured. Contact the site administrator.'));setLoading(false);return}
    const checkAccess=async()=>{
      setLoading(true)
      const {data:{session},error:sessionError}=await supabase.auth.getSession()
      if(!active)return
      if(sessionError){setGate('error');setGateMessage(sessionError.message);setLoading(false);return}
      if(!session){setGate('guest');setLoading(false);return}
      const {data:{user},error:authError}=await supabase.auth.getUser()
      if(!active)return
      if(authError){setGate('error');setGateMessage(authError.message);setLoading(false);return}
      if(!user){setGate('guest');setLoading(false);return}
      const [profileResult,roleResult,paymentResult]=await Promise.all([
        supabase.from('profiles').select('status').eq('id',user.id).maybeSingle(),
        supabase.from('user_roles').select('role').eq('user_id',user.id).maybeSingle(),
        supabase.from('payment_requests').select('id,kind,status,rejection_reason').eq('user_id',user.id).in('kind',['account_activation','creator_subscription','creator_plus_subscription']).order('created_at',{ascending:false}).limit(1).maybeSingle(),
      ])
      if(!active)return
      const queryError=profileResult.error||roleResult.error||paymentResult.error
      if(queryError){setGate('error');setGateMessage(queryError.message);setLoading(false);return}
      const profile=profileResult.data
      if(!profile){setGate('error');setGateMessage(text('Le profil associé à cette session est introuvable.','The profile linked to this session could not be found.'));setLoading(false);return}
      const latest=paymentResult.data as PendingPayment|null
      setPendingPayment(latest)
      const metadataPlan=user.user_metadata?.plan
      const derivedKind:PaymentKind=latest?.kind||(
        metadataPlan==='creator_plus'?'creator_plus_subscription':
        metadataPlan==='creator'?'creator_subscription':'account_activation'
      )
      setPaymentKind(derivedKind)
      if(profile.status!=='active'){
        if(profile.status==='suspended'||profile.status==='banned'){setGate('blocked');setGateMessage(text('Ce compte est suspendu ou désactivé. Contactez l’équipe LIKORA.','This account is suspended or disabled. Contact LIKORA support.'))}
        else setGate('pending')
        setLoading(false)
        return
      }
      const role=roleResult.data?.role
      if(admin&&role!=='admin'){setGate('not_admin');setLoading(false);return}
      if(!admin&&!creator&&role==='creator'){
        const {data:subscription,error:subscriptionError}=await supabase.from('creator_subscriptions').select('plan_id').eq('user_id',user.id).eq('status','active').gt('ends_at',new Date().toISOString()).order('ends_at',{ascending:false}).limit(1).maybeSingle()
        if(!active)return
        if(subscriptionError){setGate('error');setGateMessage(subscriptionError.message);setLoading(false);return}
        if(subscription){
          setGate(subscription.plan_id==='creator_plus'?'creator_plus_redirect':'creator_redirect')
          setLoading(false)
          return
        }
      }
      if(creator){
        if(role!=='creator'){setGate('not_creator');setLoading(false);return}
        const {data:subscription,error:subscriptionError}=await supabase.from('creator_subscriptions').select('plan_id').eq('user_id',user.id).eq('status','active').gt('ends_at',new Date().toISOString()).order('ends_at',{ascending:false}).limit(1).maybeSingle()
        if(!active)return
        if(subscriptionError){setGate('error');setGateMessage(subscriptionError.message);setLoading(false);return}
        if(!subscription){setGate('not_creator');setLoading(false);return}
        if(creatorPlus&&subscription.plan_id!=='creator_plus'){setGate('not_creator');setLoading(false);return}
      }
      setGate('active')
      setLoading(false)
    }
    void checkAccess()
    return ()=>{active=false}
  },[admin,creator,creatorPlus,refreshKey,text])
  const refreshAccess=useMemo(()=>()=>setRefreshKey(value=>value+1),[])
  if(loading)return <div className="loading-state">Chargement...</div>
  if(gate==='guest')return <Navigate to={admin?'/admin/connexion':'/connexion'} replace/>
  if(gate==='error')return <PublicLayout><section className="payment-success"><h1>{text('Vérification impossible','Unable to verify access')}</h1><p>{gateMessage}</p><Link className="btn outline" to="/connexion">{text('Retour à la connexion','Back to sign in')}</Link></section></PublicLayout>
  if(gate==='pending')return <ActivationRequired kind={paymentKind} request={pendingPayment} onValidated={refreshAccess}/>
  if(gate==='blocked')return <PublicLayout><section className="payment-success"><h1>{text('Compte indisponible','Account unavailable')}</h1><p>{gateMessage}</p><Link className="btn outline" to="/contact">{text('Contacter LIKORA','Contact LIKORA')}</Link></section></PublicLayout>
  if(gate==='creator_redirect')return <Navigate to="/creator" replace/>
  if(gate==='creator_plus_redirect')return <Navigate to="/creator-plus" replace/>
  if(gate==='not_admin')return <Navigate to="/app" replace/>
  if(gate==='not_creator')return <Navigate to="/app" replace/>
  return <AppShell admin={admin} creator={creator} creatorPlus={creatorPlus}/>
}

function AppRoutes(){
  return <AppLanguageProvider><BrowserRouter><Routes>
    <Route path="/" element={<Home/>}/>
    <Route path="/comment-ca-marche" element={<HowItWorks/>}/>
    <Route path="/tarifs" element={<Plans/>}/>
    <Route path="/a-propos" element={<About/>}/>
    <Route path="/contact" element={<Contact/>}/>
    <Route path="/conditions" element={<Legal kind="terms"/>}/>
    <Route path="/confidentialite" element={<Legal kind="privacy"/>}/>
    <Route path="/creators" element={<PublicLayout><ExploreArea/></PublicLayout>}/>
    <Route path="/creators/:creatorId" element={<PublicCreatorPage/>}/>
    <Route path="/admin/connexion" element={<AuthPage mode="login"/>}/>
    <Route path="/connexion" element={<AuthPage mode="login"/>}/>
    <Route path="/inscription" element={<AuthPage mode="signup"/>}/>
    <Route path="/paiement" element={<PaymentPage/>}/>
    <Route path="/app/*" element={<ProtectedApp/>}/>
    <Route path="/creator/*" element={<ProtectedApp creator/>}/>
    <Route path="/creator-plus/*" element={<ProtectedApp creator creatorPlus/>}/>
    <Route path="/admin/*" element={<ProtectedApp admin/>}/>
    <Route path="*" element={<Navigate to="/" replace/>}/>
  </Routes></BrowserRouter></AppLanguageProvider>
}

export default AppRoutes
