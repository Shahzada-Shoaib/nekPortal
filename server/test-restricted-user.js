async function testRestrictedUser() {
    console.log('🧪 Testing restricted user permission flow...');
    
    // First, let's assign some permissions to the editor user (id: 5)
    const loginResponse = await fetch('http://localhost:8000/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
            email: 'admin@admin.com', 
            password: 'admin123' 
        })
    });
    
    if (!loginResponse.ok) {
        console.error('❌ Superadmin login failed');
        return;
    }
    
    const loginData = await loginResponse.json();
    console.log('✅ Superadmin login successful');
    
    // Assign some permissions to editor user (id: 5)
    const permissionsPayload = {
        firmPermissions: [
            { firmId: 70, canView: true, canEdit: false, canDelete: false }
        ],
        clientPermissions: [
            { clientId: 140, canView: true, canEdit: false, canDelete: false }
        ],
        fieldPermissions: [
            { fieldName: 'type', permissionLevel: 'read' }
        ]
    };
    
    const assignResponse = await fetch('http://localhost:8000/users/5/permissions', {
        method: 'POST',
        headers: { 
            'Authorization': `Bearer ${loginData.token}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(permissionsPayload)
    });
    
    if (assignResponse.ok) {
        console.log('✅ Permissions assigned to editor user');
    } else {
        console.error('❌ Failed to assign permissions');
        return;
    }
    
    // Now test login as editor
    const editorLoginResponse = await fetch('http://localhost:8000/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
            email: 'ds.2@gmail.co', 
            password: 'hjhkjk' 
        })
    });
    
    if (!editorLoginResponse.ok) {
        console.error('❌ Editor login failed');
        return;
    }
    
    const editorData = await editorLoginResponse.json();
    console.log('✅ Editor login successful:', editorData.user);
    
    // Test editor permissions
    const editorPermResponse = await fetch('http://localhost:8000/my-permissions', {
        headers: {
            'Authorization': `Bearer ${editorData.token}`
        }
    });
    
    if (editorPermResponse.ok) {
        const permissions = await editorPermResponse.json();
        console.log('🔍 Editor permissions:', JSON.stringify(permissions, null, 2));
        
        const hasRestrictions = permissions.firmPermissions.length > 0 || 
                               permissions.clientPermissions.length > 0 || 
                               permissions.fieldPermissions.length > 0;
        
        console.log(`�� Editor has restrictions: ${hasRestrictions}`);
    } else {
        console.error('❌ Editor permission check failed');
    }
}

testRestrictedUser().catch(console.error);
