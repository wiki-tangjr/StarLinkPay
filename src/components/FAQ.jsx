import React, { useState } from 'react';
import { HelpCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { useConfig } from '../context/ConfigContext';
import { useUI } from '../context/UIContext';
import { showContactModal } from '../utils/contact';
import '../styles/glass.css';

const FAQ = () => {
  const { faqConfig, contactConfig } = useConfig();
  const { showAlert } = useUI();
  const [openIndex, setOpenIndex] = useState(null);

  const faqs = faqConfig;

  // Function to process answer text and add link to "在线客服"
  const processAnswer = (text) => {
    if (text.includes('在线客服')) {
      const parts = text.split('在线客服');
      return (
        <span>
          {parts[0]}
          <a 
            href="#" 
            onClick={(e) => {
              e.preventDefault();
              showContactModal(showAlert, contactConfig);
            }}
            className="text-[var(--glass-accent)] hover:underline font-bold"
          >
            在线客服
          </a>
          {parts[1]}
        </span>
      );
    }
    return text;
  };

  return (
    <div className="py-16 md:py-24 relative" id="faq">
      <div className="w-full max-w-4xl mx-auto px-4 sm:px-6 md:px-8">
        <div className="text-center mb-12 md:mb-16">
          <span className="text-blue-400 text-xs md:text-sm font-bold tracking-widest uppercase mb-2 block">FAQ</span>
          <h2 className="text-2xl md:text-3xl lg:text-4xl font-black text-[var(--glass-text-primary)] mb-4">常见问题解答</h2>
          <div className="w-16 md:w-20 h-1 bg-gradient-to-r from-blue-400 to-blue-600 rounded-full mx-auto"></div>
        </div>

        <div className="space-y-4">
          {faqs.map((faq, index) => (
            <div 
              key={index} 
              className={`glass transition-all duration-300 overflow-hidden animate-fade-in-up ${openIndex === index ? 'ring-2 ring-blue-500/50' : ''}`}
              style={{ animationDelay: `${index * 50}ms` }}
            >
              <button 
                className="w-full px-5 py-4 md:px-6 md:py-5 text-left flex justify-between items-center focus:outline-none"
                onClick={() => setOpenIndex(openIndex === index ? null : index)}
              >
                <div className="flex items-center">
                  <HelpCircle className={`mr-3 md:mr-4 flex-shrink-0 ${openIndex === index ? 'text-blue-400' : 'text-[var(--glass-text-secondary)]'} transition-colors`} size={20} />
                  <span className={`font-bold text-base md:text-lg ${openIndex === index ? 'text-[var(--glass-text-primary)]' : 'text-[var(--glass-text-secondary)]'} transition-colors`}>{faq.q}</span>
                </div>
                {openIndex === index ? <ChevronUp className="text-blue-400 flex-shrink-0" /> : <ChevronDown className="text-[var(--glass-text-secondary)] flex-shrink-0" />}
              </button>
              
              <div 
                className={`px-5 md:px-6 overflow-hidden transition-all duration-300 ease-in-out ${openIndex === index ? 'max-h-40 pb-6 opacity-100' : 'max-h-0 opacity-0'}`}
              >
                <p className="text-[var(--glass-text-secondary)] pl-8 md:pl-9 leading-relaxed text-xs md:text-sm">
                  {processAnswer(faq.a)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default FAQ;
