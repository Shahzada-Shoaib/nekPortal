async function testPermissionFlow() {
    console.log('🧪 Testing admin permission flow...');
    
    // Test with real admin user
    const loginResponse = await fetch('http://localhost:8000/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
            email: 'shoaib@gmail.com', 
            password: 'shoaib123' 
        })
    });
    
    if (!loginResponse.ok) {
        console.error('❌ Admin login failed');
        return;
    }
    
    const loginData = await loginResponse.json();
    console.log('✅ Admin login successful:', loginData.user);
    
    // Test permissions
    const permResponse = await fetch('http://localhost:8000/my-permissions', {
        headers: {
            'Authorization': `Bearer ${loginData.token}`
        }
    });
    
    if (permResponse.ok) {
        const permissions = await permResponse.json();
        console.log('🔍 Admin permissions:', JSON.stringify(permissions, null, 2));
        
        const hasRestrictions = permissions.firmPermissions.length > 0 || 
                               permissions.clientPermissions.length > 0 || 
                               permissions.fieldPermissions.length > 0;
        
        console.log(`🎯 Admin has restrictions: ${hasRestrictions}`);
    } else {
        console.error('❌ Permission check failed');
    }
}

testPermissionFlow().catch(console.error);
