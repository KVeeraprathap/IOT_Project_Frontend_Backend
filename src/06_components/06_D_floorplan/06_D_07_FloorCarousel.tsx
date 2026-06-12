import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { BuildingInfo } from '../../types/floor';

interface FloorCarouselProps {
  floors: { id: string; name: string }[];
  selectedFloor: string;
  onSelectFloor: (id: string) => void;
}

export function FloorCarousel({ floors, selectedFloor, onSelectFloor }: FloorCarouselProps) {
  const [currentPage, setCurrentPage] = useState(0);
  const itemsPerPage = 5;
  const totalPages = Math.ceil(floors.length / itemsPerPage) || 1;

  // Auto-scroll to page containing selectedFloor if it changes from outside
  useEffect(() => {
    const floorIndex = floors.findIndex(f => f.id === selectedFloor);
    if (floorIndex !== -1) {
      const pageIndex = Math.floor(floorIndex / itemsPerPage);
      if (pageIndex !== currentPage) {
        setCurrentPage(pageIndex);
      }
    }
  }, [selectedFloor]);

  const visibleFloors = floors.slice(currentPage * itemsPerPage, (currentPage + 1) * itemsPerPage);

  const handlePrevPage = () => setCurrentPage(prev => Math.max(0, prev - 1));
  const handleNextPage = () => setCurrentPage(prev => Math.min(totalPages - 1, prev + 1));

  // Generate page buttons
  const pageButtons = [];
  for (let i = 0; i < totalPages; i++) {
    const startNum = i * itemsPerPage + 1;
    const labelEnd = (i + 1) * itemsPerPage;
    const label = `F${startNum} to F${labelEnd}`;
    pageButtons.push(
      <button
        key={i}
        onClick={() => setCurrentPage(i)}
        className={`px-3 py-1 rounded transition ${
          currentPage === i
            ? 'bg-white text-slate-600 shadow-sm border border-slate-200'
            : 'hover:text-slate-600'
        }`}
      >
        {label}
      </button>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4 py-4 w-full max-w-4xl mx-auto pointer-events-auto">
      {/* Thumbnails Row */}
      <div className="flex items-center gap-6">
        <button 
          onClick={handlePrevPage}
          disabled={currentPage === 0}
          className={`p-1 transition ${currentPage === 0 ? 'text-slate-200 cursor-not-allowed' : 'text-slate-400 hover:text-slate-700'}`}
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <div className="flex items-end justify-center gap-4 h-[80px] min-w-[500px]">
          {visibleFloors.map((floor) => {
            const isActive = floor.id === selectedFloor;
            return (
              <button
                key={floor.id}
                onClick={() => onSelectFloor(floor.id)}
                className={`flex flex-col items-center gap-2 transition-all duration-300 w-[80px] ${
                  isActive ? 'scale-110 -translate-y-2' : 'scale-100 hover:-translate-y-1 opacity-70 hover:opacity-100'
                }`}
              >
                <div className={`rounded-xl p-1 shadow-sm transition-all w-full ${
                  isActive ? 'bg-white shadow-md border border-slate-200' : 'bg-transparent'
                }`}>
                  <div className="w-full h-[45px] bg-slate-200/50 rounded-lg overflow-hidden relative">
                    {/* Placeholder for actual 3D thumbnail. We use a stylized grid for now. */}
                    <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(#94a3b8 1px, transparent 1px)', backgroundSize: '8px 8px' }} />
                  </div>
                </div>
                <span className={`text-[10px] font-bold whitespace-nowrap overflow-hidden text-ellipsis w-full text-center ${
                  isActive ? 'text-slate-800' : 'text-slate-500'
                }`}>
                  {floor.name}
                </span>
              </button>
            );
          })}
        </div>

        <button 
          onClick={handleNextPage}
          disabled={currentPage >= totalPages - 1}
          className={`p-1 transition ${currentPage >= totalPages - 1 ? 'text-slate-200 cursor-not-allowed' : 'text-slate-400 hover:text-slate-700'}`}
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      {/* Pagination Row */}
      <div className="flex items-center gap-4 text-[10px] font-bold text-slate-400">
        <button 
          onClick={handlePrevPage}
          disabled={currentPage === 0}
          className={`transition ${currentPage === 0 ? 'text-slate-200 cursor-not-allowed' : 'hover:text-slate-600'}`}
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        
        <div className="flex items-center gap-2">
          {pageButtons}
        </div>

        <button 
          onClick={handleNextPage}
          disabled={currentPage >= totalPages - 1}
          className={`transition ${currentPage >= totalPages - 1 ? 'text-slate-200 cursor-not-allowed' : 'hover:text-slate-600'}`}
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
