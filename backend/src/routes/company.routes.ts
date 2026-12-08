import { Router } from 'express';
import { query } from '../db/database.js';
import { sendSuccess, sendError } from '../common/response.js';
import { authenticate, requireRole, AuthRequest, logAudit } from '../middleware/auth.js';

const router = Router();

const MAX_LOGO_BYTES = 512 * 1024; // 512 KB
const LOGO_DATA_URL_REGEX = /^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,([A-Za-z0-9+/=\s]+)$/;

async function ensureAndGetCompanyRow(): Promise<any> {
  let result = await query('SELECT * FROM company_settings WHERE id = 1');
  if (!result.rows[0]) {
    await query(`
      INSERT INTO company_settings (id, short_name, legal_name, default_brand, showroom_prefix_enabled)
      VALUES (1, 'Mon Entreprise', 'Mon Entreprise', '', FALSE)
      ON CONFLICT (id) DO NOTHING
    `);
    result = await query('SELECT * FROM company_settings WHERE id = 1');
  }
  return result.rows[0];
}

function mapPublicBranding(row: any) {
  return {
    shortName: row.short_name || 'Mon Entreprise',
    legalName: row.legal_name || row.short_name || 'Mon Entreprise',
    tagline: row.tagline || '',
    logoDataUrl: row.logo_data_url || null,
  };
}

function mapCompanyProfile(row: any) {
  return {
    shortName: row.short_name || 'Mon Entreprise',
    legalName: row.legal_name || row.short_name || 'Mon Entreprise',
    factureName: row.facture_name || '',
    tagline: row.tagline || '',
    activity: row.activity || '',
    capital: row.capital || '',
    address: row.address || '',
    phone: row.phone || '',
    email: row.email || '',
    rc: row.rc || '',
    nif: row.nif || '',
    art: row.art || '',
    nis: row.nis || '',
    logoDataUrl: row.logo_data_url || null,
    defaultBrand: row.default_brand || '',
    showroomPrefixEnabled: Boolean(row.showroom_prefix_enabled),
    updatedAt: row.updated_at,
  };
}

function sanitizeLogoForAudit(profile: ReturnType<typeof mapCompanyProfile>) {
  return {
    ...profile,
    logoDataUrl: profile.logoDataUrl ? '[LOGO_CONFIGURED]' : null,
  };
}

function cleanString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

// Public branding endpoint (no auth) — returns ONLY non-sensitive UI branding
router.get('/public', async (_req, res) => {
  try {
    const row = await ensureAndGetCompanyRow();
    return sendSuccess(res, mapPublicBranding(row));
  } catch (err: any) {
    return sendError(res, err.message || 'Erreur lors du chargement du profil public', 500);
  }
});

// Authenticated full company profile
router.get('/', authenticate, async (_req: AuthRequest, res) => {
  try {
    const row = await ensureAndGetCompanyRow();
    return sendSuccess(res, mapCompanyProfile(row));
  } catch (err: any) {
    return sendError(res, err.message || 'Erreur lors du chargement du profil entreprise', 500);
  }
});

// Admin-only update of company profile
router.put('/', authenticate, requireRole('ADMIN'), async (req: AuthRequest, res) => {
  try {
    const body = req.body || {};
    const shortName = cleanString(body.shortName, 100);
    const legalName = cleanString(body.legalName, 255);

    if (!shortName) {
      return sendError(res, 'Le nom court (Nom affiché dans l\'application) est requis.', 400);
    }
    if (!legalName) {
      return sendError(res, 'La raison sociale est requise.', 400);
    }

    const factureName = cleanString(body.factureName, 255);
    const tagline = cleanString(body.tagline, 255);
    const activity = cleanString(body.activity, 255);
    const capital = cleanString(body.capital, 100);
    const address = cleanString(body.address, 1000);
    const phone = cleanString(body.phone, 150);
    const email = cleanString(body.email, 150);
    const rc = cleanString(body.rc, 100);
    const nif = cleanString(body.nif, 100);
    const art = cleanString(body.art, 100);
    const nis = cleanString(body.nis, 100);
    const defaultBrand = cleanString(body.defaultBrand, 100);
    const showroomPrefixEnabled = Boolean(body.showroomPrefixEnabled);

    const existingRow = await ensureAndGetCompanyRow();
    const oldProfile = mapCompanyProfile(existingRow);

    let logoDataUrl: string | null = existingRow.logo_data_url || null;
    if (body.logoDataUrl !== undefined) {
      if (body.logoDataUrl === null || body.logoDataUrl === '') {
        logoDataUrl = null;
      } else if (typeof body.logoDataUrl === 'string') {
        const trimmedLogo = body.logoDataUrl.trim();
        const match = LOGO_DATA_URL_REGEX.exec(trimmedLogo);
        if (!match) {
          return sendError(
            res,
            'Format de logo non supporté. Formats autorisés : PNG, JPG, WebP, SVG.',
            400
          );
        }
        const base64Payload = match[2].replace(/\s+/g, '');
        const decodedBytes = Buffer.from(base64Payload, 'base64').length;
        if (decodedBytes > MAX_LOGO_BYTES) {
          return sendError(
            res,
            'Le logo dépasse la taille maximale autorisée (512 Ko).',
            400
          );
        }
        logoDataUrl = `data:image/${match[1]};base64,${base64Payload}`;
      } else {
        return sendError(res, 'Format de logo invalide.', 400);
      }
    }

    const updateRes = await query(
      `UPDATE company_settings
       SET short_name = $1,
           legal_name = $2,
           facture_name = $3,
           tagline = $4,
           activity = $5,
           capital = $6,
           address = $7,
           phone = $8,
           email = $9,
           rc = $10,
           nif = $11,
           art = $12,
           nis = $13,
           logo_data_url = $14,
           default_brand = $15,
           showroom_prefix_enabled = $16,
           updated_at = NOW()
       WHERE id = 1
       RETURNING *`,
      [
        shortName,
        legalName,
        factureName,
        tagline,
        activity,
        capital,
        address,
        phone,
        email,
        rc,
        nif,
        art,
        nis,
        logoDataUrl,
        defaultBrand,
        showroomPrefixEnabled,
      ]
    );

    const updatedProfile = mapCompanyProfile(updateRes.rows[0]);

    await logAudit(
      req.user,
      'UPDATE_COMPANY_SETTINGS',
      'COMPANY_SETTINGS',
      1,
      `Mise à jour du profil entreprise : ${updatedProfile.legalName} (${updatedProfile.shortName})`,
      null,
      JSON.stringify(sanitizeLogoForAudit(oldProfile)),
      JSON.stringify(sanitizeLogoForAudit(updatedProfile))
    );

    return sendSuccess(res, updatedProfile, 'Profil entreprise enregistré avec succès');
  } catch (err: any) {
    return sendError(res, err.message || 'Erreur lors de la mise à jour du profil entreprise', 500);
  }
});

export default router;
