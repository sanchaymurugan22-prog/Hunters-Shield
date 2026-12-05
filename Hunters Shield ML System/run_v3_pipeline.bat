@echo off
call .venv\Scripts\activate
python src\build_dual_target_dataset_v3.py
if errorlevel 1 exit /b 1
python src\validate_dual_target_dataset_v3.py
if errorlevel 1 exit /b 1
python src\train_dual_models_v3.py
if errorlevel 1 exit /b 1
echo V3 dataset and models built successfully.
pause
