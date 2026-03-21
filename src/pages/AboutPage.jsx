import React from 'react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import AboutUs from '../components/AboutUs';
import PageContainer from '../components/PageContainer';

const AboutPage = () => {
  return (
    <PageContainer className="font-sans text-[var(--glass-text-primary)] flex flex-col">
      <Navbar />
      <main className="flex-grow pt-16 md:pt-20">
        <AboutUs />
      </main>
      <Footer />
    </PageContainer>
  );
};

export default AboutPage;
