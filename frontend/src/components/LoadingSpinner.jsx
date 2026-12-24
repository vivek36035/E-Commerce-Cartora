const LoadingSpinner = ({ fullScreen = false, label = 'Loading...' }) => {
  const inner = (
    <div className="flex flex-col items-center justify-center gap-3 py-12">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#e7e4dc] border-t-[#111111]" />
      {label && <p className="text-sm text-[#66635c] font-medium">{label}</p>}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">{inner}</div>
    );
  }
  return inner;
};

export default LoadingSpinner;
