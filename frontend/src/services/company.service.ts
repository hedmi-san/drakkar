import api from './api';
import type { ApiResponse, CompanyProfile, PublicCompanyBranding } from '../types';

export type CompanyProfileUpdatePayload = Omit<CompanyProfile, 'updatedAt'>;

export const companyService = {
  async getPublicBranding(): Promise<PublicCompanyBranding> {
    const { data } = await api.get<ApiResponse<PublicCompanyBranding>>('/company/public');
    return data.data;
  },

  async getCompanyProfile(): Promise<CompanyProfile> {
    const { data } = await api.get<ApiResponse<CompanyProfile>>('/company');
    return data.data;
  },

  async updateCompanyProfile(payload: CompanyProfileUpdatePayload): Promise<CompanyProfile> {
    const { data } = await api.put<ApiResponse<CompanyProfile>>('/company', payload);
    return data.data;
  },
};
