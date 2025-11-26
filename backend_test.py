#!/usr/bin/env python3
"""
Backend Test Suite for ERP GasTech
Testing Fleet Management flow (Jornadas + Despesas)
"""

import requests
import json
import uuid
from datetime import datetime

# Configuration
BASE_URL = "https://pipemaster-app.preview.emergentagent.com/api"
ADMIN_EMAIL = "admin@gastech.com"
ADMIN_PASSWORD = "admin123"
TECNICO_EMAIL = "tecnico@gastech.com"
TECNICO_PASSWORD = "tecnico123"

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
        
        response = self.admin_session.post(f"{BASE_URL}/users/register", json=user_data)
        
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
    
    def verify_final_state(self):
        """Verify the final state of the client after OS activation"""
        print("\n🔍 Verifying final state...")
        
        # Get all clients and find our test client
        response = self.session.get(f"{BASE_URL}/clientes")
        
        if response.status_code == 200:
            clients = response.json()
            client = None
            for c in clients:
                if c.get('id') == self.test_client_id:
                    client = c
                    break
            
            if not client:
                print(f"❌ Test client not found in client list")
                return False
            
            print(f"📊 Final Client State:")
            print(f"   - Name: {client.get('nome', 'N/A')}")
            print(f"   - OS: {client.get('os', 'N/A')}")
            print(f"   - OS Activated: {client.get('os_ativada', False)}")
            print(f"   - Completion Percentage: {client.get('percentual_conclusao', 0)}%")
            print(f"   - Final Deadline: {client.get('prazo_final', 'N/A')}")
            
            # Verify stages
            etapas = client.get('etapas', [])
            print(f"   - Total Stages: {len(etapas)}")
            
            # Detailed validation
            validation_results = []
            
            # Check os_ativada
            if client.get('os_ativada') == True:
                validation_results.append("✅ os_ativada: true")
            else:
                validation_results.append("❌ os_ativada should be true")
            
            # Check etapas exist and have 12 elements
            if len(etapas) == 12:
                validation_results.append("✅ etapas: 12 elements")
            else:
                validation_results.append(f"❌ etapas should have 12 elements, found {len(etapas)}")
            
            # Check first stage (OS RECEBIDA)
            if len(etapas) > 0:
                first_stage = etapas[0]
                if first_stage.get('nome') == 'OS RECEBIDA' and first_stage.get('concluida') == True and first_stage.get('data_conclusao'):
                    validation_results.append("✅ etapas[0] (OS RECEBIDA): completed with date")
                else:
                    validation_results.append(f"❌ etapas[0] should be completed: {first_stage}")
            
            # Check remaining stages (1-11)
            completed_stages = 0
            for i, stage in enumerate(etapas):
                if stage.get('concluida'):
                    completed_stages += 1
                    
                if i > 0:  # Skip first stage
                    if stage.get('concluida') == False and stage.get('data_conclusao') is None:
                        continue  # This is correct
                    else:
                        validation_results.append(f"❌ etapas[{i}] ({stage.get('nome')}) should be incomplete")
                        break
            else:
                if completed_stages == 1:
                    validation_results.append("✅ Only first stage completed, others pending")
                else:
                    validation_results.append(f"❌ Expected 1 completed stage, found {completed_stages}")
            
            # Check percentage
            expected_percentage = 8.33
            actual_percentage = client.get('percentual_conclusao', 0)
            if abs(actual_percentage - expected_percentage) < 0.1:
                validation_results.append(f"✅ percentual_conclusao: {actual_percentage}% (expected ~8.33%)")
            else:
                validation_results.append(f"❌ percentual_conclusao should be ~8.33%, found {actual_percentage}%")
            
            # Check prazo_final
            if client.get('prazo_final') == '2025-12-31':
                validation_results.append("✅ prazo_final: 2025-12-31")
            else:
                validation_results.append(f"❌ prazo_final should be 2025-12-31, found {client.get('prazo_final')}")
            
            print("\n🔍 Validation Results:")
            for result in validation_results:
                print(f"   {result}")
            
            # Print detailed stage information
            print(f"\n📋 Detailed Stage Information:")
            for i, stage in enumerate(etapas):
                status = "✅" if stage.get('concluida') else "⏳"
                print(f"   {i:2d}. {status} {stage.get('nome', 'N/A'):20} | Completed: {stage.get('concluida', False):5} | Date: {stage.get('data_conclusao', 'None')}")
            
            # Count validation failures
            failures = [r for r in validation_results if r.startswith("❌")]
            if len(failures) == 0:
                print(f"\n🎉 ALL VALIDATIONS PASSED! OS activation working correctly for pre-registered clients.")
                return True
            else:
                print(f"\n❌ {len(failures)} validation(s) failed. OS activation has issues.")
                return False
                
        else:
            print(f"❌ Failed to get client - Status: {response.status_code}")
            print(f"Response: {response.text}")
            return False
    
    def cleanup(self):
        """Clean up test data"""
        if self.test_client_id:
            print(f"\n🧹 Cleaning up test client...")
            response = self.session.delete(f"{BASE_URL}/clientes/{self.test_client_id}")
            if response.status_code == 200:
                print(f"✅ Test client deleted successfully")
            else:
                print(f"⚠️  Failed to delete test client - Status: {response.status_code}")
    
    def run_complete_test(self):
        """Run the complete OS activation test flow"""
        print("🚀 Starting Complete OS Activation Test for Pre-Registered Clients")
        print("=" * 80)
        
        try:
            # Step 1: Login
            if not self.login():
                return False
            
            # Step 2: Create test client without OS
            if not self.create_test_client_without_os():
                return False
            
            # Step 3: Update client adding OS
            if not self.update_client_add_os():
                return False
            
            # Step 4: Activate OS
            if not self.activate_os():
                return False
            
            # Step 5: Verify final state
            success = self.verify_final_state()
            
            return success
            
        except Exception as e:
            print(f"❌ Test failed with exception: {str(e)}")
            return False
        finally:
            # Always cleanup
            self.cleanup()

def main():
    """Main test execution"""
    tester = BackendTester()
    success = tester.run_complete_test()
    
    print("\n" + "=" * 80)
    if success:
        print("🎉 TEST SUITE COMPLETED SUCCESSFULLY!")
        print("✅ OS activation for pre-registered clients is working correctly.")
    else:
        print("❌ TEST SUITE FAILED!")
        print("🔧 OS activation for pre-registered clients needs attention.")
    
    return success

if __name__ == "__main__":
    main()