import { createContext, useContext } from 'react';

/**
 * Opens the shared inquiry ("Konsultasiya üçün müraciət") modal.
 * Context keys prefill the form:
 *   destination  'germany' | 'turkey' | 'azerbaijan'
 *   specialty    key under "specialties.*"
 *   clinic / sanatorium / service   display names shown in their own field
 */
export const InquiryContext = createContext({ openInquiry: () => {} });

export const useInquiry = () => useContext(InquiryContext);

/** Query params that open the modal from a plain link: ?inquiry=1&destination=…&specialty=… */
export const INQUIRY_PARAMS = ['inquiry', 'destination', 'specialty', 'clinic', 'sanatorium', 'service', 'step'];
