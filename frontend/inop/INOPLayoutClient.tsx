'use client';

import RegisterSWINOP from "../components/INOP/RegisterSW";

export default function INOPLayoutClient({
  children,
}: {
  children: React.ReactNode;
}) {
  
  return (
    <>
      <RegisterSWINOP />
      {children}
    </>
  );
}
