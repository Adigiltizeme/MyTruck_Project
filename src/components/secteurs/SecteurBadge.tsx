import React from 'react';

/** Pastille du secteur d'une commande. Rien n'est affiché sans secteur. */
const SecteurBadge: React.FC<{ nom?: string | null; className?: string }> = ({ nom, className = '' }) => {
    if (!nom) return null;
    return (
        <span
            className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-200 ${className}`}
            title="Secteur du magasin"
        >
            {nom}
        </span>
    );
};

export default SecteurBadge;
