#!/usr/bin/env python3
"""
Backend Test Suite for ERP GasTech
Testing FO25 PDF Form Generation
"""

import requests
import json
import uuid
from datetime import datetime
import os

# Configuration
BASE_URL = "https://field-service-erp.preview.emergentagent.com/api"
ADMIN_EMAIL = "admin@gastech.com"
ADMIN_PASSWORD = "admin123"
TECNICO_EMAIL = "tecnico@gastech.com"
TECNICO_PASSWORD = "tecnico123"

# Test data for FO25 PDF generation
FUNCIONARIO_ID = "8e1388b2-3e53-4d6f-afe9-bec90e42caf1"
FUNCIONARIO_NOME = "João Silva"
FUNCIONARIO_CARGO = "Técnico de Segurança do Trabalho"

class FleetManagementTester:
    def __init__(self):
        self.admin_session = requests.Session()
        self.tecnico_session = requests.Session()
        self.admin_token = None
        self.tecnico_token = None
        self.tecnico_user_id = None
        self.veiculo_id = None
        self.jornada_id = None
        self.despesas_ids = []
        
    def login_admin(self):
        """Test admin login functionality"""
        print("🔐 Testing admin login...")
        
        login_data = {
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        }
        
        response = self.admin_session.post(f"{BASE_URL}/auth/login", json=login_data)
        
        if response.status_code == 200:
            data = response.json()
            print(f"✅ Admin login successful - User: {data['user']['name']} ({data['user']['role']})")
            
            # Extract session token from cookies
            if 'session_token' in response.cookies:
                self.admin_token = response.cookies['session_token']
                print(f"✅ Admin session token obtained")
            
            return True
        else:
            print(f"❌ Admin login failed - Status: {response.status_code}")
            print(f"Response: {response.text}")
            return False
    
    def create_tecnico_user(self):
        """FLUXO 1: Create technical user"""
        print("\n👤 FLUXO 1: Creating technical user...")
        
        user_data = {
            "email": TECNICO_EMAIL,
            "password": TECNICO_PASSWORD,
            "name": "João Técnico",
            "role": "tecnico"
        }
        
        response = self.admin_session.post(f"{BASE_URL}/auth/register", json=user_data)
        
        if response.status_code == 200:
            user = response.json()
            self.tecnico_user_id = user['user']['id']
            print(f"✅ Technical user created successfully")
            print(f"   - Name: {user['user']['name']}")
            print(f"   - Email: {user['user']['email']}")
            print(f"   - Role: {user['user']['role']}")
            print(f"   - ID: {self.tecnico_user_id}")
            return True
        else:
            # User might already exist, try to login
            print(f"⚠️  User creation failed (might already exist) - Status: {response.status_code}")
            return self.login_tecnico()  # Try to login instead
    
    def login_tecnico(self):
        """Login as technical user"""
        print("\n🔐 Testing technical user login...")
        
        login_data = {
            "email": TECNICO_EMAIL,
            "password": TECNICO_PASSWORD
        }
        
        response = self.tecnico_session.post(f"{BASE_URL}/auth/login", json=login_data)
        
        if response.status_code == 200:
            data = response.json()
            self.tecnico_user_id = data['user']['id']
            print(f"✅ Technical user login successful - User: {data['user']['name']} ({data['user']['role']})")
            
            # Extract session token from cookies
            if 'session_token' in response.cookies:
                self.tecnico_token = response.cookies['session_token']
                print(f"✅ Technical user session token obtained")
            
            return True
        else:
            print(f"❌ Technical user login failed - Status: {response.status_code}")
            print(f"Response: {response.text}")
            return False
    
    def list_available_vehicles(self):
        """FLUXO 2: List available vehicles"""
        print("\n🚗 FLUXO 2: Listing available vehicles...")
        
        response = self.tecnico_session.get(f"{BASE_URL}/veiculos")
        
        if response.status_code == 200:
            veiculos = response.json()
            print(f"✅ Vehicles listed successfully - Found {len(veiculos)} vehicles")
            
            # Find an available vehicle
            available_vehicles = [v for v in veiculos if v.get('status') == 'disponivel']
            
            if available_vehicles:
                self.veiculo_id = available_vehicles[0]['id']
                print(f"✅ Found available vehicle:")
                print(f"   - ID: {self.veiculo_id}")
                print(f"   - Placa: {available_vehicles[0].get('placa', 'N/A')}")
                print(f"   - Modelo: {available_vehicles[0].get('modelo', 'N/A')}")
                print(f"   - Status: {available_vehicles[0].get('status', 'N/A')}")
                print(f"   - KM Atual: {available_vehicles[0].get('km_atual', 'N/A')}")
                return True
            else:
                print(f"❌ No available vehicles found")
                # Create a test vehicle
                return self.create_test_vehicle()
        else:
            print(f"❌ Failed to list vehicles - Status: {response.status_code}")
            print(f"Response: {response.text}")
            return False
    
    def create_test_vehicle(self):
        """Create a test vehicle if none available"""
        print("\n🚗 Creating test vehicle...")
        
        vehicle_data = {
            "placa": "TEST-1234",
            "modelo": "Fiat Strada",
            "ano": 2020,
            "cor": "Branca",
            "km_inicial": 25000,
            "km_atual": 25000,
            "status": "disponivel"
        }
        
        response = self.admin_session.post(f"{BASE_URL}/veiculos", json=vehicle_data)
        
        if response.status_code == 200:
            result = response.json()
            veiculo = result.get('veiculo', {})
            self.veiculo_id = veiculo['id']
            print(f"✅ Test vehicle created successfully")
            print(f"   - ID: {self.veiculo_id}")
            print(f"   - Placa: {veiculo.get('placa', 'N/A')}")
            print(f"   - Status: {veiculo.get('status', 'N/A')}")
            return True
        else:
            print(f"❌ Failed to create test vehicle - Status: {response.status_code}")
            print(f"Response: {response.text}")
            return False

    def start_journey(self):
        """FLUXO 2: Start journey (Check-in)"""
        print("\n🚀 FLUXO 2: Starting journey (Check-in)...")
        
        journey_data = {
            "veiculo_id": self.veiculo_id,
            "checklist": {
                "calibracao_pneus": True,
                "nivel_agua_radiador": True,
                "nivel_oleo": True,
                "farois_lanternas": True,
                "km_inicial": 25000,
                "observacoes": "Veículo em boas condições"
            }
        }
        
        response = self.tecnico_session.post(f"{BASE_URL}/jornadas/iniciar", json=journey_data)
        
        if response.status_code == 200:
            jornada = response.json()
            self.jornada_id = jornada['id']
            print(f"✅ Journey started successfully")
            print(f"   - Journey ID: {self.jornada_id}")
            print(f"   - Vehicle ID: {jornada.get('veiculo_id', 'N/A')}")
            print(f"   - Vehicle Plate: {jornada.get('veiculo_placa', 'N/A')}")
            print(f"   - Driver: {jornada.get('motorista_nome', 'N/A')}")
            print(f"   - Initial KM: {jornada.get('km_inicial', 'N/A')}")
            print(f"   - Active: {jornada.get('ativa', 'N/A')}")
            return True
        else:
            print(f"❌ Failed to start journey - Status: {response.status_code}")
            print(f"Response: {response.text}")
            return False

    def verify_active_journey(self):
        """Verify active journey exists"""
        print("\n🔍 Verifying active journey...")
        
        response = self.tecnico_session.get(f"{BASE_URL}/jornadas?ativa=true")
        
        if response.status_code == 200:
            jornadas = response.json()
            active_journeys = [j for j in jornadas if j.get('ativa') == True]
            
            if active_journeys:
                print(f"✅ Found {len(active_journeys)} active journey(s)")
                for journey in active_journeys:
                    if journey.get('id') == self.jornada_id:
                        print(f"✅ Our test journey is active:")
                        print(f"   - ID: {journey.get('id', 'N/A')}")
                        print(f"   - Vehicle: {journey.get('veiculo_placa', 'N/A')}")
                        print(f"   - Driver: {journey.get('motorista_nome', 'N/A')}")
                        return True
                
                print(f"❌ Our test journey not found in active journeys")
                return False
            else:
                print(f"❌ No active journeys found")
                return False
        else:
            print(f"❌ Failed to get active journeys - Status: {response.status_code}")
            print(f"Response: {response.text}")
            return False

    def verify_vehicle_in_use(self):
        """Verify vehicle status is 'em_uso'"""
        print("\n🔍 Verifying vehicle status...")
        
        response = self.tecnico_session.get(f"{BASE_URL}/veiculos")
        
        if response.status_code == 200:
            veiculos = response.json()
            for veiculo in veiculos:
                if veiculo.get('id') == self.veiculo_id:
                    status = veiculo.get('status', 'N/A')
                    print(f"✅ Vehicle found:")
                    print(f"   - ID: {veiculo.get('id', 'N/A')}")
                    print(f"   - Placa: {veiculo.get('placa', 'N/A')}")
                    print(f"   - Status: {status}")
                    
                    if status == 'em_uso':
                        print(f"✅ Vehicle status is correctly 'em_uso'")
                        return True
                    else:
                        print(f"❌ Vehicle status should be 'em_uso', found '{status}'")
                        return False
            
            print(f"❌ Vehicle not found")
            return False
        else:
            print(f"❌ Failed to get vehicles - Status: {response.status_code}")
            print(f"Response: {response.text}")
            return False
    
    def register_food_expense(self):
        """FLUXO 3: Register food expense"""
        print("\n🍽️ FLUXO 3: Registering food expense...")
        
        expense_data = {
            "jornada_id": self.jornada_id,
            "veiculo_id": self.veiculo_id,
            "motorista_id": self.tecnico_user_id,
            "motorista_nome": "João Técnico",
            "tipo": "alimentacao",
            "valor": 45.00,
            "descricao": "Almoço no restaurante",
            "latitude": -12.9714,
            "longitude": -38.5014
        }
        
        response = self.tecnico_session.post(f"{BASE_URL}/despesas-viagem", json=expense_data)
        
        if response.status_code == 200:
            despesa = response.json()
            self.despesas_ids.append(despesa['id'])
            print(f"✅ Food expense registered successfully")
            print(f"   - ID: {despesa.get('id', 'N/A')}")
            print(f"   - Type: {despesa.get('tipo', 'N/A')}")
            print(f"   - Value: R$ {despesa.get('valor', 'N/A')}")
            print(f"   - Description: {despesa.get('descricao', 'N/A')}")
            return True
        else:
            print(f"❌ Failed to register food expense - Status: {response.status_code}")
            print(f"Response: {response.text}")
            return False

    def register_fuel_expense(self):
        """FLUXO 3: Register fuel expense"""
        print("\n⛽ FLUXO 3: Registering fuel expense...")
        
        expense_data = {
            "jornada_id": self.jornada_id,
            "veiculo_id": self.veiculo_id,
            "motorista_id": self.tecnico_user_id,
            "motorista_nome": "João Técnico",
            "tipo": "combustivel",
            "valor": 300.00,
            "descricao": "Abastecimento Posto Shell",
            "km_odometro": 25100,
            "valor_por_litro": 5.50,
            "litros_abastecidos": 54.54,
            "latitude": -12.9714,
            "longitude": -38.5014
        }
        
        response = self.tecnico_session.post(f"{BASE_URL}/despesas-viagem", json=expense_data)
        
        if response.status_code == 200:
            despesa = response.json()
            self.despesas_ids.append(despesa['id'])
            print(f"✅ Fuel expense registered successfully")
            print(f"   - ID: {despesa.get('id', 'N/A')}")
            print(f"   - Type: {despesa.get('tipo', 'N/A')}")
            print(f"   - Value: R$ {despesa.get('valor', 'N/A')}")
            print(f"   - Description: {despesa.get('descricao', 'N/A')}")
            print(f"   - Odometer KM: {despesa.get('km_odometro', 'N/A')}")
            print(f"   - Liters: {despesa.get('litros_abastecidos', 'N/A')}")
            print(f"   - Price per liter: R$ {despesa.get('valor_por_litro', 'N/A')}")
            return True
        else:
            print(f"❌ Failed to register fuel expense - Status: {response.status_code}")
            print(f"Response: {response.text}")
            return False

    def list_expenses(self):
        """FLUXO 3: List expenses for journey"""
        print("\n📋 FLUXO 3: Listing expenses for journey...")
        
        response = self.tecnico_session.get(f"{BASE_URL}/despesas-viagem?jornada_id={self.jornada_id}")
        
        if response.status_code == 200:
            despesas = response.json()
            print(f"✅ Expenses listed successfully - Found {len(despesas)} expenses")
            
            if len(despesas) >= 2:
                print(f"✅ Expected 2 expenses, found {len(despesas)}")
                for i, despesa in enumerate(despesas):
                    print(f"   {i+1}. {despesa.get('tipo', 'N/A')} - R$ {despesa.get('valor', 'N/A')} - {despesa.get('descricao', 'N/A')}")
                return True
            else:
                print(f"❌ Expected 2 expenses, found {len(despesas)}")
                return False
        else:
            print(f"❌ Failed to list expenses - Status: {response.status_code}")
            print(f"Response: {response.text}")
            return False

    def update_location(self):
        """FLUXO 4: Update location"""
        print("\n📍 FLUXO 4: Updating location...")
        
        location_data = {
            "latitude": -12.9800,
            "longitude": -38.5100
        }
        
        response = self.tecnico_session.post(f"{BASE_URL}/jornadas/{self.jornada_id}/localizacao", json=location_data)
        
        if response.status_code == 200:
            result = response.json()
            print(f"✅ Location updated successfully")
            print(f"   - Success: {result.get('success', False)}")
            print(f"   - Message: {result.get('message', 'N/A')}")
            return True
        else:
            print(f"❌ Failed to update location - Status: {response.status_code}")
            print(f"Response: {response.text}")
            return False

    def finalize_journey(self):
        """FLUXO 5: Finalize journey (Check-out)"""
        print("\n🏁 FLUXO 5: Finalizing journey (Check-out)...")
        
        finalize_data = {
            "km_final": 25150,
            "ocorrencias": "Tudo OK, sem problemas"
        }
        
        response = self.tecnico_session.post(f"{BASE_URL}/jornadas/{self.jornada_id}/finalizar", json=finalize_data)
        
        if response.status_code == 200:
            result = response.json()
            print(f"✅ Journey finalized successfully")
            print(f"   - Success: {result.get('success', False)}")
            print(f"   - Message: {result.get('message', 'N/A')}")
            return True
        else:
            print(f"❌ Failed to finalize journey - Status: {response.status_code}")
            print(f"Response: {response.text}")
            return False

    def verify_journey_finalized(self):
        """Verify journey is finalized"""
        print("\n🔍 Verifying journey finalized...")
        
        response = self.tecnico_session.get(f"{BASE_URL}/jornadas")
        
        if response.status_code == 200:
            jornadas = response.json()
            for jornada in jornadas:
                if jornada.get('id') == self.jornada_id:
                    ativa = jornada.get('ativa', True)
                    km_rodados = jornada.get('km_rodados', 0)
                    km_inicial = jornada.get('km_inicial', 0)
                    km_final = jornada.get('km_final', 0)
                    
                    print(f"✅ Journey found:")
                    print(f"   - ID: {jornada.get('id', 'N/A')}")
                    print(f"   - Active: {ativa}")
                    print(f"   - Initial KM: {km_inicial}")
                    print(f"   - Final KM: {km_final}")
                    print(f"   - KM Driven: {km_rodados}")
                    
                    if not ativa and km_rodados == 150:
                        print(f"✅ Journey correctly finalized")
                        return True
                    else:
                        print(f"❌ Journey not properly finalized")
                        return False
            
            print(f"❌ Journey not found")
            return False
        else:
            print(f"❌ Failed to get journeys - Status: {response.status_code}")
            print(f"Response: {response.text}")
            return False

    def verify_vehicle_available(self):
        """Verify vehicle is back to available status"""
        print("\n🔍 Verifying vehicle back to available...")
        
        response = self.tecnico_session.get(f"{BASE_URL}/veiculos")
        
        if response.status_code == 200:
            veiculos = response.json()
            for veiculo in veiculos:
                if veiculo.get('id') == self.veiculo_id:
                    status = veiculo.get('status', 'N/A')
                    km_atual = veiculo.get('km_atual', 0)
                    
                    print(f"✅ Vehicle found:")
                    print(f"   - ID: {veiculo.get('id', 'N/A')}")
                    print(f"   - Placa: {veiculo.get('placa', 'N/A')}")
                    print(f"   - Status: {status}")
                    print(f"   - Current KM: {km_atual}")
                    
                    if status == 'disponivel' and km_atual == 25150:
                        print(f"✅ Vehicle correctly back to available with updated KM")
                        return True
                    else:
                        print(f"❌ Vehicle status or KM not properly updated")
                        return False
            
            print(f"❌ Vehicle not found")
            return False
        else:
            print(f"❌ Failed to get vehicles - Status: {response.status_code}")
            print(f"Response: {response.text}")
            return False

    def cleanup(self):
        """Clean up test data"""
        print(f"\n🧹 Cleaning up test data...")
        
        # Clean up vehicle if created
        if self.veiculo_id:
            response = self.admin_session.delete(f"{BASE_URL}/veiculos/{self.veiculo_id}")
            if response.status_code == 200:
                print(f"✅ Test vehicle deleted successfully")
            else:
                print(f"⚠️  Failed to delete test vehicle - Status: {response.status_code}")
        
        print(f"✅ Cleanup completed")
    
    def run_complete_fleet_test(self):
        """Run the complete Fleet Management test flow"""
        print("🚀 Starting Complete Fleet Management Test (Jornadas + Despesas)")
        print("=" * 80)
        
        try:
            # FLUXO 1: Create Technical User
            print("\n" + "="*50)
            print("FLUXO 1: CRIAR USUÁRIO TÉCNICO")
            print("="*50)
            
            if not self.login_admin():
                return False
            
            if not self.create_tecnico_user():
                return False
            
            # FLUXO 2: Check-in (Start Journey)
            print("\n" + "="*50)
            print("FLUXO 2: CHECK-IN (INICIAR JORNADA)")
            print("="*50)
            
            if not self.login_tecnico():
                return False
            
            if not self.list_available_vehicles():
                return False
            
            if not self.start_journey():
                return False
            
            if not self.verify_active_journey():
                return False
            
            if not self.verify_vehicle_in_use():
                return False
            
            # FLUXO 3: Register Expenses
            print("\n" + "="*50)
            print("FLUXO 3: REGISTRAR DESPESAS")
            print("="*50)
            
            if not self.register_food_expense():
                return False
            
            if not self.register_fuel_expense():
                return False
            
            if not self.list_expenses():
                return False
            
            # FLUXO 4: Update Location
            print("\n" + "="*50)
            print("FLUXO 4: ATUALIZAR LOCALIZAÇÃO")
            print("="*50)
            
            if not self.update_location():
                return False
            
            # FLUXO 5: Check-out (Finalize Journey)
            print("\n" + "="*50)
            print("FLUXO 5: CHECK-OUT (FINALIZAR JORNADA)")
            print("="*50)
            
            if not self.finalize_journey():
                return False
            
            if not self.verify_journey_finalized():
                return False
            
            if not self.verify_vehicle_available():
                return False
            
            return True
            
        except Exception as e:
            print(f"❌ Test failed with exception: {str(e)}")
            import traceback
            traceback.print_exc()
            return False
        finally:
            # Always cleanup
            self.cleanup()

class FO25PDFTester:
    def __init__(self):
        self.session = requests.Session()
        self.admin_token = None
        
    def login_admin(self):
        """Login as admin user"""
        print("🔐 Testing admin login...")
        
        login_data = {
            "email": ADMIN_EMAIL,
            "password": ADMIN_PASSWORD
        }
        
        response = self.session.post(f"{BASE_URL}/auth/login", json=login_data)
        
        if response.status_code == 200:
            data = response.json()
            print(f"✅ Admin login successful - User: {data['user']['name']} ({data['user']['role']})")
            
            # Extract session token from cookies
            if 'session_token' in response.cookies:
                self.admin_token = response.cookies['session_token']
                print(f"✅ Admin session token obtained")
            
            return True
        else:
            print(f"❌ Admin login failed - Status: {response.status_code}")
            print(f"Response: {response.text}")
            return False
    
    def use_existing_session(self):
        """Use existing session token from cookies file"""
        print("🔐 Using existing session token...")
        
        try:
            # Read session token from cookies file
            with open('/tmp/cookies_test.txt', 'r') as f:
                content = f.read()
                # Extract session token from cookie file
                for line in content.split('\n'):
                    if 'session_token' in line and not line.startswith('#'):
                        parts = line.split('\t')
                        if len(parts) >= 7:
                            token = parts[6]
                            self.session.cookies.set('session_token', token)
                            print(f"✅ Session token loaded from file")
                            return True
            
            print("❌ No valid session token found in cookies file")
            return False
            
        except Exception as e:
            print(f"❌ Error reading cookies file: {str(e)}")
            return False
    
    def test_fo25_pdf_generation(self):
        """Test FO25 PDF form generation"""
        print(f"\n📄 Testing FO25 PDF generation for employee {FUNCIONARIO_NOME}...")
        
        # Request data
        request_data = {
            "template_codigo": "FO25"
        }
        
        # Make API call
        response = self.session.post(
            f"{BASE_URL}/rh/funcionarios/{FUNCIONARIO_ID}/gerar-formulario",
            json=request_data
        )
        
        print(f"📊 API Response Status: {response.status_code}")
        print(f"📊 Content-Type: {response.headers.get('Content-Type', 'N/A')}")
        print(f"📊 Content-Length: {len(response.content)} bytes")
        
        if response.status_code == 200:
            # Verify Content-Type
            content_type = response.headers.get('Content-Type', '')
            if content_type == 'application/pdf':
                print("✅ Content-Type is correct: application/pdf")
            else:
                print(f"❌ Wrong Content-Type: {content_type}")
                return False
            
            # Verify file size
            file_size = len(response.content)
            if file_size > 3000:
                print(f"✅ PDF size is adequate: {file_size} bytes (> 3000 bytes)")
            else:
                print(f"❌ PDF size too small: {file_size} bytes (should be > 3000 bytes)")
                return False
            
            # Save PDF to file
            try:
                with open('/tmp/fo25_ajustado.pdf', 'wb') as f:
                    f.write(response.content)
                print("✅ PDF saved to /tmp/fo25_ajustado.pdf")
            except Exception as e:
                print(f"❌ Error saving PDF: {str(e)}")
                return False
            
            # Verify PDF is not corrupted (basic check)
            if response.content.startswith(b'%PDF-'):
                print("✅ PDF file appears to be valid (starts with %PDF-)")
            else:
                print("❌ PDF file appears to be corrupted (doesn't start with %PDF-)")
                return False
            
            # Additional validation - check if PDF ends properly
            if response.content.endswith(b'%%EOF') or b'%%EOF' in response.content[-50:]:
                print("✅ PDF file appears to be complete (contains %%EOF)")
            else:
                print("⚠️  PDF file might be incomplete (no %%EOF found)")
            
            print(f"\n🎉 FO25 PDF GENERATION TEST SUCCESSFUL!")
            print(f"   ✅ Employee: {FUNCIONARIO_NOME}")
            print(f"   ✅ Position: {FUNCIONARIO_CARGO}")
            print(f"   ✅ Template: FO25")
            print(f"   ✅ File size: {file_size} bytes")
            print(f"   ✅ Saved to: /tmp/fo25_ajustado.pdf")
            
            return True
            
        else:
            print(f"❌ FO25 PDF generation failed - Status: {response.status_code}")
            print(f"Response: {response.text}")
            return False
    
    def run_fo25_test(self):
        """Run the complete FO25 PDF test"""
        print("📄 Starting FO25 PDF Form Generation Test")
        print("=" * 60)
        
        try:
            # Try to use existing session first
            if not self.use_existing_session():
                # If no existing session, login
                if not self.login_admin():
                    return False
            
            # Test FO25 PDF generation
            if not self.test_fo25_pdf_generation():
                return False
            
            return True
            
        except Exception as e:
            print(f"❌ Test failed with exception: {str(e)}")
            import traceback
            traceback.print_exc()
            return False

def main():
    """Main test execution"""
    # Run FO25 PDF test
    fo25_tester = FO25PDFTester()
    fo25_success = fo25_tester.run_fo25_test()
    
    print("\n" + "=" * 80)
    if fo25_success:
        print("🎉 FO25 PDF GENERATION TEST COMPLETED SUCCESSFULLY!")
        print("✅ FO25 form generation is working correctly:")
        print("   ✅ Authentication working")
        print("   ✅ PDF generated successfully")
        print("   ✅ Correct Content-Type (application/pdf)")
        print("   ✅ Adequate file size (> 3000 bytes)")
        print("   ✅ PDF file is valid and not corrupted")
        print("   ✅ File saved to /tmp/fo25_ajustado.pdf")
    else:
        print("❌ FO25 PDF GENERATION TEST FAILED!")
        print("🔧 FO25 form generation system needs attention.")
    
    return fo25_success

if __name__ == "__main__":
    main()