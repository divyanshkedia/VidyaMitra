import React, { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { Navigate } from 'react-router-dom';

const RoleRoute = ({ role, children }) => {
  const [profileRole, setProfileRole] = useState(undefined); // undefined = loading

  useEffect(() => {
    const fetchRole = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setProfileRole(null);
        return;
      }
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', session.user.id)
        .single();
      if (error) setProfileRole(null);
      else setProfileRole(profile?.role || null);
    };
    fetchRole();
  }, []);

  if (profileRole === undefined) return <p style={{textAlign:'center', marginTop:'50px'}}>Loading...</p>;
  return profileRole === role ? children : <Navigate to="/login" />;
};

export default RoleRoute;
