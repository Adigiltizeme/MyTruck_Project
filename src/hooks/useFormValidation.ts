import { useCallback } from 'react';
import { CommandeMetier } from '../types/business.types';
import { ValidationErrors } from '../types/validation.types';
import { ERROR_MESSAGES } from '../components/constants/errorMessages';
import { canBypassQuoteLimit } from '../utils/role-helpers';
import { VehicleValidationService } from '../services/vehicle-validation.service';

export const useFormValidation = (
    formData: Partial<CommandeMetier>,
    isCession: boolean = false,
    userRole?: string // 🆕 Rôle utilisateur pour bypass devis obligatoire
) => {
    const validateStep = useCallback((step: number): ValidationErrors => {
        const errors: ValidationErrors = {};

        switch (step) {
            case 1: // Articles
                if (!formData.articles?.nombre || formData.articles.nombre <= 0) {
                    errors.articles = {
                        ...errors.articles,
                        nombre: ERROR_MESSAGES.articles
                    };
                }
                break;

            case 2: // Informations client OU Magasin de destination (pour cession)
                if (isCession) {
                    // Validation pour cession: magasin de destination requis
                    // Deux modes possibles:
                    // - Mode "Liste" : magasinDestination.id doit être renseigné
                    // - Mode "Manuel" : name et address doivent être renseignés (id peut être vide)

                    const hasListSelection = !!formData.magasinDestination?.id;
                    const hasManualInput =
                        !!formData.magasinDestination?.name?.trim() &&
                        !!formData.magasinDestination?.address?.trim();

                    if (!hasListSelection && !hasManualInput) {
                        // Aucun des deux modes n'est rempli
                        errors.magasinDestination = {
                            id: 'Sélectionnez un magasin de la liste ou saisissez les informations manuellement'
                        };
                    } else if (!hasListSelection) {
                        // Mode manuel : vérifier que name et address sont renseignés
                        if (!formData.magasinDestination?.name?.trim()) {
                            errors.magasinDestination = {
                                ...errors.magasinDestination,
                                name: 'Le nom du magasin est requis en mode manuel'
                            };
                        }
                        if (!formData.magasinDestination?.address?.trim()) {
                            errors.magasinDestination = {
                                ...errors.magasinDestination,
                                address: 'L\'adresse du magasin est requise en mode manuel'
                            };
                        }
                    }
                } else {
                    // Validation pour commande normale: informations client requises
                    if (!formData.client?.nom?.trim()) {
                        errors.client = {
                            ...errors.client,
                            nom: ERROR_MESSAGES.required
                        };
                    }

                    if (!formData.client?.telephone?.principal) {
                        errors.client = {
                            ...errors.client,
                            telephone: {
                                principal: ERROR_MESSAGES.required
                            }
                        };
                    }

                    if (!formData.client?.adresse?.ligne1?.trim()) {
                        errors.client = {
                            ...errors.client,
                            adresse: {
                                ...errors.client?.adresse,
                                ligne1: ERROR_MESSAGES.adresse.required
                            }
                        };
                    }

                    if (!formData.client?.adresse?.etage) {
                        errors.client = {
                            ...errors.client,
                            adresse: {
                                ...errors.client?.adresse,
                                etage: ERROR_MESSAGES.adresse.etage
                            }
                        };
                    }

                    if (!formData.client?.adresse?.interphone) {
                        errors.client = {
                            ...errors.client,
                            adresse: {
                                ...errors.client?.adresse,
                                interphone: ERROR_MESSAGES.adresse.interphone
                            }
                        };
                    }
                }
                break;

            case 3: // Livraison
                if (!formData.dates?.livraison) {
                    errors.dates = {
                        ...errors.dates,
                        livraison: ERROR_MESSAGES.required
                    };
                }

                if (!formData.livraison?.creneau) {
                    errors.livraison = {
                        ...errors.livraison,
                        creneau: ERROR_MESSAGES.required
                    };
                }

                // Offre spéciale : heure de retrait imposée et hauteur de l'article (elle fixe le tarif)
                if (formData.livraison?.offreSpecialeId) {
                    if (!formData.livraison?.heureRetrait) {
                        errors.livraison = {
                            ...errors.livraison,
                            heureRetrait: ERROR_MESSAGES.required
                        };
                    }
                    if (!(Number(formData.articles?.dimensions?.[0]?.hauteur) > 0)) {
                        errors.livraison = {
                            ...errors.livraison,
                            offreSpeciale: "Hauteur de l'article requise pour l'offre (étape Articles)"
                        };
                    }
                }

                if (!formData.livraison?.vehicule) {
                    errors.livraison = {
                        ...errors.livraison,
                        vehicule: ERROR_MESSAGES.required
                    };
                }

                // ✅ VALIDATION VÉHICULE ADAPTÉ selon dimensions articles
                if (formData.articles?.dimensions && formData.articles.dimensions.length > 0 && formData.livraison?.vehicule) {
                    const recommendedVehicle = VehicleValidationService.recommendVehicle(
                        formData.articles.dimensions,
                        formData.articles.canBeTilted || false,
                        // Poids des "autres articles" (nombre × poids moyen), absents de la liste des dimensions
                        (formData.articles?.autresArticles || 0) * (formData.articles?.autresArticlesPoids || 0)
                    );

                    if (!recommendedVehicle) {
                        errors.livraison = {
                            ...errors.livraison,
                            vehicule: 'Aucun véhicule disponible ne peut transporter ces articles. Veuillez vérifier les dimensions.'
                        };
                    } else {
                        // Vérifier si le véhicule sélectionné peut transporter tous les articles
                        const vehiculeTypes: ('1M3' | '6M3' | '10M3' | '20M3')[] = ['1M3', '6M3', '10M3', '20M3'];
                        const selectedVehicleIndex = vehiculeTypes.indexOf(formData.livraison.vehicule as any);
                        const recommendedVehicleIndex = vehiculeTypes.indexOf(recommendedVehicle);

                        if (selectedVehicleIndex < recommendedVehicleIndex) {
                            errors.livraison = {
                                ...errors.livraison,
                                vehicule: `Véhicule ${recommendedVehicle} minimum requis pour ces articles (sélectionné: ${formData.livraison.vehicule})`
                            };
                        }
                    }
                }

                // ✅ VALIDATION NOMBRE D'ÉQUIPIERS REQUIS selon articles et conditions livraison
                if (formData.articles?.dimensions && formData.articles.dimensions.length > 0) {
                    // Extraire deliveryConditions depuis les détails de livraison
                    const deliveryConditions = typeof formData.livraison?.details === 'string'
                        ? JSON.parse(formData.livraison.details || '{}')
                        : (formData.livraison?.details || {});

                    // ✅ INCLURE LES "AUTRES ARTICLES" dans le calcul du nombre total
                    const quantityFromDimensions = formData.articles.dimensions.reduce((sum, article) => sum + (article.quantite || 1), 0);
                    const autresArticlesCount = formData.articles?.autresArticles || 0;
                    deliveryConditions.totalItemCount = quantityFromDimensions + autresArticlesCount;

                    // ✅ Créer le tableau allArticles incluant les "autres articles"
                    const autresArticlesPoids = formData.articles?.autresArticlesPoids || 0;
                    const allArticles = [...formData.articles.dimensions];
                    if (autresArticlesCount > 0 && autresArticlesPoids > 0) {
                        allArticles.push({
                            nom: 'Autres articles',
                            quantite: autresArticlesCount,
                            poids: autresArticlesPoids,
                            longueur: 0,
                            largeur: 0,
                            hauteur: 0
                        } as any);
                    }

                    // ✅ Ajouter autresArticlesTotalWeight
                    deliveryConditions.autresArticlesTotalWeight = autresArticlesCount * autresArticlesPoids;

                    const validation = VehicleValidationService.validateCrewSize(
                        formData.livraison?.equipiers ?? 0,
                        allArticles,
                        deliveryConditions
                    );

                    // ✅ CAS SPÉCIAL: Devis obligatoire si ≥3 équipiers requis
                    if (validation.requiredCrewSize >= 3) {
                        if (!canBypassQuoteLimit(userRole)) {
                            errors.livraison = {
                                ...errors.livraison,
                                devis: `Devis obligatoire: ${validation.triggeredConditions.join(', ')}`
                            };
                        } else {
                            console.log(`✅ Admin bypass: Devis obligatoire ignoré (≥3 équipiers requis)`);
                        }
                    } else if (!validation.isValid && validation.requiredCrewSize > 0) {
                        // ✅ FIX: Bloquer uniquement si des équipiers SONT RÉELLEMENT REQUIS (requiredCrewSize > 0)
                        // Si requiredCrewSize === 0, alors 0 équipier sélectionné est valide
                        if (!canBypassQuoteLimit(userRole)) {
                            errors.livraison = {
                                ...errors.livraison,
                                equipiers: `${validation.requiredCrewSize} équipier(s) requis pour cette livraison. ${validation.triggeredConditions.join(', ')}`
                            };
                        } else {
                            console.log(`✅ Admin bypass: ${formData.livraison?.equipiers} équipiers autorisés (requis: ${validation.requiredCrewSize})`);
                        }
                    }
                }

                // ✅ Bloquer si >2 équipiers - SAUF si admin (bypass devis obligatoire)
                if ((formData.livraison?.equipiers ?? 0) > 2) {
                    if (!canBypassQuoteLimit(userRole)) {
                        errors.livraison = {
                            ...errors.livraison,
                            equipiers: ERROR_MESSAGES.equipiers.max
                        };
                    } else {
                        console.log(`✅ Admin bypass: ${formData.livraison?.equipiers} équipiers autorisés`);
                    }
                }

                // ✅ Bloquer si devis obligatoire (distance > 50km) - SAUF si admin
                if (formData.financier?.devisObligatoire === true) {
                    if (!canBypassQuoteLimit(userRole)) {
                        // Combiner avec message existant si déjà présent
                        const existingDevisError = errors.livraison?.devis;
                        const distanceMessage = 'Distance supérieure à 50km';

                        errors.livraison = {
                            ...errors.livraison,
                            devis: existingDevisError
                                ? `${existingDevisError} + ${distanceMessage}`
                                : `Devis obligatoire: ${distanceMessage}`
                        };
                    } else {
                        console.log('✅ Admin bypass: Devis obligatoire ignoré (distance >50km)');
                    }
                }

                break;

            case 4: // Récapitulatif
                // ✅ Validation manager uniquement si commande en création (pas d'ID)
                // En modification, le manager est déjà renseigné et ne doit pas être re-validé
                if (!formData.id && !formData.magasin?.manager) {
                    errors.magasin = {
                        ...errors.magasin,
                        manager: ERROR_MESSAGES.required
                    };
                }
                // Secteur obligatoire en création si le magasin a des secteurs actifs
                if (!formData.id && formData.secteurRequis && !formData.secteurId) {
                    errors.magasin = {
                        ...errors.magasin,
                        secteur: ERROR_MESSAGES.required
                    };
                }

                break;
        }

        return errors;
    }, [formData]); // isCession retiré des dépendances car il ne change pas pendant le cycle de vie du hook

    const validateForm = useCallback(() => {
        const errors = {
            ...validateStep(1),
            ...validateStep(2),
            ...validateStep(3),
            ...validateStep(4)
        };

        return {
            isValid: Object.keys(errors).length === 0,
            errors
        };
    }, [validateStep]);

    return { validateStep, validateForm };
};