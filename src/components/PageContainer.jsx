
const PageContainer = ({ children, className = '' }) => {
  return (
    <div className={`animate-page-enter min-h-screen flex flex-col overflow-x-hidden w-full ${className}`}>
      {children}
    </div>
  );
};

export default PageContainer;
