# Flowchart Admin Guidebook Adminduk

Flowchart ini mengikuti simbol dan alur pada sketsa manual: input, keputusan, proses, dan penyimpanan database.

```mermaid
flowchart TD
    A([MULAI]) --> B[/INPUT EMAIL DAN PASSWORD/]
    B --> C{VALID DAN AKUN AKTIF?}
    C -- TIDAK --> B
    C -- YA --> D[ DASHBOARD ADMIN ]

    D --> E[KELOLA AKUN]
    D --> F[MENU DAFDUK DAN CAPIL]
    D --> G[ DIREKTORI SOP, RIWAYAT SOP, ARSIP ]

    E --> E1[BUAT / UBAH / AKTIFKAN AKUN]
    E1 --> E2[ATUR ROLE DAN DIVISI MENTOR]
    E2 --> U[(DB USER)]

    F --> F1{PILIH DIVISI}
    F1 -- DAFDUK --> H[PILIH LAYANAN DAN KLASIFIKASI]
    H --> H1[PILIH KONDISI BERKAS]
    H1 --> H2[HITUNG STATUS DAN SUSUN TEMPLATE PLAVON]
    H2 --> H3[/TAMPILKAN HASIL VALID, BTL, ATAU TDP/]
    H1 -. ADMIN EDIT KONDISI DALAM DESA .-> HD[UBAH KONDISI DALAM DESA]
    HD --> DB1[(DB KONFIGURASI DAFDUK)]
    DB1 -. KONDISI AKTIF .-> H2

    F1 -- CAPIL --> I[PILIH LAYANAN DAN KATEGORI]
    I --> I1[PILIH KONDISI BERKAS]
    I1 --> I2[HITUNG STATUS DAN SUSUN TEMPLATE OPERATOR]
    I2 --> I3[/TAMPILKAN HASIL VALID, BTL, ATAU TDP/]
    I1 -. ADMIN EDIT KONDISI KEMATIAN .-> ID[UBAH KONDISI CAPIL]
    ID --> DB2[(DB KONFIGURASI CAPIL)]
    DB2 -. KONDISI AKTIF .-> I2

    G --> G1{PILIH HALAMAN}
    G1 -- DIREKTORI --> G2[TAMBAH / EDIT SOP]
    G2 --> G3{TINDAKAN SOP}
    G3 -- SIMPAN --> DB3[(DB SOP CASES)]
    G3 -- ARSIPKAN --> G4[PINDAHKAN KE ARSIP]
    G4 --> DB3
    G1 -- RIWAYAT --> G5[LIHAT RIWAYAT PERUBAHAN]
    G1 -- ARSIP --> G6[LIHAT / PULIHKAN SOP]
    G5 --> DB4[(DB AUDIT SOP)]
    G6 --> DB3
    G6 -- PULIHKAN --> G2

    U --> D
    H3 --> D
    I3 --> D
    DB3 --> D
    DB4 --> D

    classDef process fill:#202428,stroke:#d9e0e8,color:#ffffff,stroke-width:1.5px;
    classDef input fill:#202428,stroke:#d9e0e8,color:#ffffff,stroke-width:1.5px;
    classDef decision fill:#202428,stroke:#ffffff,color:#ffffff,stroke-width:1.5px;
    classDef database fill:#15191d,stroke:#d9e0e8,color:#ffffff,stroke-width:1.5px;
    class A,B,H3,I3 process;
    class C,F1,G1,G3 decision;
    class U,DB1,DB2,DB3,DB4 database;
    linkStyle default stroke:#d9e0e8,color:#ffffff,stroke-width:1.4px;
```

Catatan: pengaturan kondisi hanya muncul pada halaman yang memang sudah memiliki editor kondisi. Hasil verifikasi dibuat otomatis dari kondisi berkas yang dipilih.

