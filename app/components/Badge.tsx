import React from 'react';

interface BadgeProps {
  cls: string;
  txt: string;
}

export const Badge: React.FC<BadgeProps> = ({ cls, txt }) => {
  return <span className={`badge ${cls}`}>{txt}</span>;
};