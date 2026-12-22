# Restoration Guide

This guide explains how to restore the application from backups.

## 1. Database Restoration

To restore the PostgreSQL database from a `.sql.gz` backup file:

1.  **Locate the backup file** in `backups/db/`.
2.  **Unzip the backup file**:
    ```bash
    gunzip -k backups/db/invoice_db_TIMESTAMP.sql.gz
    ```
3.  **Drop and recreate the database** (Warning: this deletes current data):
    ```bash
    sudo -u postgres psql -c "DROP DATABASE invoice_db;"
    sudo -u postgres psql -c "CREATE DATABASE invoice_db;"
    sudo -u postgres psql -c "ALTER DATABASE invoice_db OWNER TO invoice_user;"
    ```
4.  **Import the data**:
    ```bash
    psql -U invoice_user -d invoice_db -f backups/db/invoice_db_TIMESTAMP.sql
    ```

## 2. PDF Storage Restoration

To restore the PDF storage from a `.tar.gz` backup file:

1.  **Locate the backup file** in `backups/pdfs/`.
2.  **Ensure the target directory exists**:
    ```bash
    mkdir -p data/pdfs
    ```
3.  **Extract the files**:
    ```bash
    tar -xzf backups/pdfs/invoice_pdfs_TIMESTAMP.tar.gz -C data/pdfs/
    ```

## 3. Post-Restoration Verification

After restoring the data:

1.  Restart the application:
    ```bash
    pm2 restart invoice-generator
    ```
2.  Login to the dashboard and verify that invoices and PDFs are accessible.
3.  Check the `data/pdfs` directory to ensure files are correctly placed.
