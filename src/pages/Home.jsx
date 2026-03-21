import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Banner from '../components/Banner';
import RealTimeFeed from '../components/RealTimeFeed';
import ProductList from '../components/ProductList';
import Posts from '../components/Posts';
import Comments from '../components/Comments';
import FAQ from '../components/FAQ';
import Brands from '../components/Brands';
import Footer from '../components/Footer';
import PaymentModal from '../components/PaymentModal';
import PageContainer from '../components/PageContainer';
import '../styles/glass.css';

function Home() {
  const [selectedProduct, setSelectedProduct] = useState(null);
  const navigate = useNavigate();

  const handleSelectProduct = (product) => {
    // Navigate to the new Product Detail Page
    navigate(`/product/${product.id}`, { state: { product } });
  };

  const handleCloseModal = () => {
    setSelectedProduct(null);
  };

  return (
    <PageContainer className="font-sans text-[var(--glass-text-primary)]">
      <Navbar />
      <Banner />
      <RealTimeFeed />
      <ProductList onSelectProduct={handleSelectProduct} />
      <Posts />
      <Comments />
      <FAQ />
      <Brands />
      <Footer />
      
      {/* Payment Modal 保留备用，如果需要在首页快速查看详情 */}
      {selectedProduct && (
        <PaymentModal 
          product={selectedProduct} 
          onClose={handleCloseModal} 
        />
      )}
    </PageContainer>
  );
}

export default Home;
