import { motion } from 'framer-motion';
import { ArrowRight, Shield, Star, Gift, ChevronDown } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import heroBg from '@/assets/hero-bg.jpg';
import ThemeToggle from '@/components/ThemeToggle';
import LanguageSwitcher from '@/components/LanguageSwitcher';

export default function LandingPage() {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const features = [
    { icon: Star,   title: t('landing.feature_points_title'),  desc: t('landing.feature_points_desc')  },
    { icon: Gift,   title: t('landing.feature_rewards_title'), desc: t('landing.feature_rewards_desc') },
    { icon: Shield, title: t('landing.feature_secure_title'),  desc: t('landing.feature_secure_desc')  },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Hero */}
      <section className="relative h-screen flex items-center justify-center overflow-hidden">
        <img
          src={heroBg}
          alt="Elegant restaurant ambiance"
          className="absolute inset-0 w-full h-full object-cover"
          width={1920}
          height={1080}
        />
        <div className="absolute inset-0" style={{ background: 'var(--gradient-hero)' }} />

        {/* Top-right controls */}
        <div className="absolute top-6 end-6 z-20 flex items-center gap-2">
          <LanguageSwitcher variant="ghost" />
          <ThemeToggle />
        </div>

        <div className="relative z-10 text-center px-6 max-w-3xl">
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-5xl md:text-7xl font-display font-bold mb-6 leading-tight"
            style={{ color: 'hsl(30, 25%, 95%)' }}
          >
            {t('landing.hero_title')}{' '}
            <span className="text-gradient-warm">{t('landing.hero_highlight')}</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="text-lg md:text-xl mb-10 max-w-xl mx-auto"
            style={{ color: 'hsl(30, 15%, 75%)' }}
          >
            {t('landing.hero_subtitle')}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="flex flex-col sm:flex-row gap-4 justify-center"
          >
            <button
              onClick={() => navigate('/login')}
              className="btn-warm text-base px-8 py-4 flex items-center justify-center gap-2"
            >
              {t('landing.cta_signin')} <ArrowRight className="w-5 h-5" />
            </button>
            <button
              onClick={() => navigate('/register')}
              className="px-8 py-4 rounded-lg text-base font-medium border transition-all duration-300 hover:bg-primary-foreground/10"
              style={{ color: 'hsl(30, 25%, 90%)', borderColor: 'hsla(30, 25%, 90%, 0.3)' }}
            >
              {t('landing.cta_register')}
            </button>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.2 }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2"
        >
          <ChevronDown className="w-6 h-6 animate-bounce" style={{ color: 'hsl(30, 25%, 70%)' }} />
        </motion.div>
      </section>

      {/* Features */}
      <section className="py-24 px-6 bg-background">
        <div className="max-w-5xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-16"
          >
            <h2 className="text-3xl md:text-4xl font-display font-bold text-foreground mb-4">
              {t('landing.features_title')} <span className="text-gradient-warm">FidélitéPro</span>?
            </h2>
            <p className="text-muted-foreground max-w-lg mx-auto">
              {t('landing.features_subtitle')}
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8">
            {features.map((f, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.15 }}
                className="card-elegant text-center"
              >
                <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-5">
                  <f.icon className="w-7 h-7 text-primary" />
                </div>
                <h3 className="font-display text-xl font-semibold text-foreground mb-3">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-6 bg-secondary">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          className="max-w-2xl mx-auto text-center"
        >
          <h2 className="text-3xl font-display font-bold text-foreground mb-4">
            {t('landing.cta_section_title')}
          </h2>
          <p className="text-muted-foreground mb-8">
            {t('landing.cta_section_sub')}
          </p>
          <button onClick={() => navigate('/register')} className="btn-warm text-base px-8 py-4">
            {t('landing.cta_start')}
          </button>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-6 border-t border-border bg-background">
        <p className="text-center text-sm text-muted-foreground">
          {t('landing.footer')}
        </p>
      </footer>
    </div>
  );
}
