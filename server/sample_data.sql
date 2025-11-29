-- Sample Partner Firms
INSERT INTO partner_firms (name, type, contact_info, address) VALUES 
('Khan & Associates Law Firm', 'Law', 'contact@khan-law.com, +92-300-1234567', 'Main Boulevard, Lahore'),
('Tech Consultancy Solutions', 'Consulting', 'info@techconsult.com, +92-321-9876543', 'DHA Phase 5, Karachi'),
('Financial Advisory Group', 'Accounting', 'contact@fag.com, +92-333-5551234', 'F-7 Markaz, Islamabad'),
('Legal Partners Ltd', 'Law', 'hello@legalpartners.pk, +92-302-7778888', 'Gulberg III, Lahore'),
('Business Strategy Inc', 'Consulting', 'team@bizstrategy.com, +92-345-9999111', 'Clifton Block 2, Karachi');

-- Sample Clients
INSERT INTO clients (partner_firm_id, name, email, phone, client_type, status) VALUES 
-- Khan & Associates clients
(1, 'ABC Manufacturing Ltd', 'ceo@abcmfg.com', '+92-42-35551234', 'Corporate', 'active'),
(1, 'John Smith', 'john.smith@email.com', '+92-300-1111222', 'Individual', 'active'),
(1, 'XYZ Foundation', 'info@xyzfoundation.org', '+92-321-3334444', 'NGO', 'active'),

-- Tech Consultancy clients  
(2, 'StartupTech Solutions', 'contact@startuptech.pk', '+92-333-5556666', 'Corporate', 'active'),
(2, 'Digital Marketing Pro', 'hello@digitalmarketing.com', '+92-345-7778888', 'Corporate', 'active'),

-- Financial Advisory clients
(3, 'Retail Chain Pakistan', 'finance@retailchain.pk', '+92-51-2223333', 'Corporate', 'active'),
(3, 'Sarah Ahmed', 'sarah.ahmed@gmail.com', '+92-300-4445555', 'Individual', 'active'),

-- Legal Partners clients
(4, 'Construction Co Ltd', 'legal@constructionco.pk', '+92-42-6667777', 'Corporate', 'active'),
(4, 'Property Developers', 'info@propertydev.com', '+92-321-8889999', 'Corporate', 'active'),

-- Business Strategy clients
(5, 'E-commerce Ventures', 'team@ecommerce.pk', '+92-21-1112222', 'Corporate', 'active'),
(5, 'Food Chain Restaurant', 'contact@foodchain.com', '+92-333-3334444', 'Corporate', 'active');
