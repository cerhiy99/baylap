'use client';
import React from 'react';
import dynamic from 'next/dynamic';
const SeoFilterDescriptionForm = dynamic(() => import('./SeoFilterDescriptionForm'), {
  ssr: false, // Вимикає server-side rendering для цього компонента
});

const page = () => {
  return (
    <div>
      <SeoFilterDescriptionForm />
    </div>
  );
};

export default page;
